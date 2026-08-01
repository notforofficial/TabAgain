import Foundation
import Darwin

public struct ScriptResult: Equatable, Sendable {
    public let exitCode: Int32
    public let stdout: String
    public let stderr: String

    public var succeeded: Bool {
        exitCode == 0
    }

    public var combinedOutput: String {
        let parts = [stdout, stderr].map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
        return parts.joined(separator: "\n")
    }
}

public final class ScriptRunner: Sendable {
    public init() {}

    public func run(
        executableURL: URL,
        arguments: [String],
        environment: [String: String] = [:]
    ) async throws -> ScriptResult {
        let process = Process()
        process.executableURL = executableURL
        process.arguments = arguments

        var mergedEnvironment = ProcessInfo.processInfo.environment
        for (key, value) in environment {
            mergedEnvironment[key] = value
        }
        process.environment = mergedEnvironment

        let stdoutPipe = Pipe()
        let stderrPipe = Pipe()
        process.standardOutput = stdoutPipe
        process.standardError = stderrPipe

        try Task.checkCancellation()
        try process.run()

        let cancellationContext = ProcessCancellationContext(
            process: process,
            outputHandles: [
                stdoutPipe.fileHandleForReading,
                stderrPipe.fileHandleForReading
            ]
        )
        let stdoutTask = Task.detached {
            stdoutPipe.fileHandleForReading.readDataToEndOfFile()
        }
        let stderrTask = Task.detached {
            stderrPipe.fileHandleForReading.readDataToEndOfFile()
        }
        let waitTask = Task.detached {
            process.waitUntilExit()
            return process.terminationStatus
        }

        return try await withTaskCancellationHandler {
            let exitCode = await waitTask.value
            try Task.checkCancellation()

            let stdoutData = await stdoutTask.value
            let stderrData = await stderrTask.value

            return ScriptResult(
                exitCode: exitCode,
                stdout: String(data: stdoutData, encoding: .utf8) ?? "",
                stderr: String(data: stderrData, encoding: .utf8) ?? ""
            )
        } onCancel: {
            cancellationContext.cancel()
        }
    }
}

private final class ProcessCancellationContext: @unchecked Sendable {
    private let lock = NSLock()
    private let process: Process
    private let outputHandles: [FileHandle]
    private var cancellationRequested = false

    init(process: Process, outputHandles: [FileHandle]) {
        self.process = process
        self.outputHandles = outputHandles
    }

    func cancel() {
        lock.lock()
        guard cancellationRequested == false else {
            lock.unlock()
            return
        }
        cancellationRequested = true
        lock.unlock()

        if process.isRunning {
            let processIdentifier = process.processIdentifier
            let descendants = descendantProcessIdentifiers(of: processIdentifier)
            for descendant in descendants.reversed() {
                _ = Darwin.kill(descendant, SIGTERM)
            }
            _ = Darwin.kill(processIdentifier, SIGTERM)
        }

        for handle in outputHandles {
            try? handle.close()
        }
    }

    private func descendantProcessIdentifiers(of root: pid_t) -> [pid_t] {
        var descendants: [pid_t] = []
        var pending = [root]

        while let parent = pending.popLast() {
            let requiredCount = proc_listchildpids(parent, nil, 0)
            guard requiredCount > 0 else { continue }

            var children = [pid_t](repeating: 0, count: Int(requiredCount))
            let returnedCount = proc_listchildpids(
                parent,
                &children,
                Int32(children.count * MemoryLayout<pid_t>.stride)
            )
            guard returnedCount > 0 else { continue }

            let validChildren = children
                .prefix(min(children.count, Int(returnedCount)))
                .filter { $0 > 0 }
            descendants.append(contentsOf: validChildren)
            pending.append(contentsOf: validChildren)
        }

        return descendants
    }
}
