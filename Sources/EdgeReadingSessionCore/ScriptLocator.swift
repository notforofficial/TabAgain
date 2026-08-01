import Foundation

public struct ScriptLocations: Equatable, Sendable {
    public let rootDirectory: URL
    public let saveScript: URL
    public let restoreScript: URL
}

public enum ScriptLocator {
    public static func locate(
        currentDirectory: URL = URL(fileURLWithPath: FileManager.default.currentDirectoryPath, isDirectory: true),
        executablePath: String? = CommandLine.arguments.first,
        bundleResourceURL: URL? = Bundle.main.resourceURL,
        fileManager: FileManager = .default
    ) -> ScriptLocations? {
        var candidates: [URL] = []

        if let bundleResourceURL {
            candidates.append(bundleResourceURL.appendingPathComponent("Scripts", isDirectory: true))
            candidates.append(bundleResourceURL)
        }

        candidates.append(currentDirectory)
        candidates.append(currentDirectory.appendingPathComponent("edge-reading-session", isDirectory: true))

        if let executablePath {
            var executableURL = URL(fileURLWithPath: executablePath)
            if executableURL.path.isEmpty == false {
                executableURL.deleteLastPathComponent()
                for _ in 0..<8 {
                    candidates.append(executableURL)
                    candidates.append(executableURL.appendingPathComponent("edge-reading-session", isDirectory: true))
                    executableURL.deleteLastPathComponent()
                }
            }
        }

        var seen = Set<String>()
        for candidate in candidates {
            let standardized = candidate.standardizedFileURL
            guard seen.insert(standardized.path).inserted else { continue }

            let saveScript = standardized.appendingPathComponent("save-edge-session.sh", isDirectory: false)
            let restoreScript = standardized.appendingPathComponent("restore-edge-session.sh", isDirectory: false)
            let appleScriptDirectory = standardized.appendingPathComponent("scripts", isDirectory: true)

            if fileManager.isExecutableFile(atPath: saveScript.path),
               fileManager.isExecutableFile(atPath: restoreScript.path),
               fileManager.fileExists(atPath: appleScriptDirectory.path) {
                return ScriptLocations(
                    rootDirectory: standardized,
                    saveScript: saveScript,
                    restoreScript: restoreScript
                )
            }
        }

        return nil
    }
}
