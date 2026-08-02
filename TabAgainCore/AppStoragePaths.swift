import Foundation

public struct AppStoragePaths: Equatable, Sendable {
    public static let storageDirectoryName = "TabAgain"

    public let applicationSupportDirectory: URL
    public let sessionsDirectory: URL
    public let logsDirectory: URL
    public let temporarySessionsDirectory: URL

    public init(applicationSupportDirectory: URL) {
        self.applicationSupportDirectory = applicationSupportDirectory
        self.sessionsDirectory = applicationSupportDirectory.appendingPathComponent("sessions", isDirectory: true)
        self.logsDirectory = applicationSupportDirectory.appendingPathComponent("logs", isDirectory: true)
        self.temporarySessionsDirectory = applicationSupportDirectory.appendingPathComponent("temporary-sessions", isDirectory: true)
    }

    public static func defaultPaths(fileManager: FileManager = .default) throws -> AppStoragePaths {
        guard let base = fileManager.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else {
            throw StorageError.applicationSupportUnavailable
        }

        return AppStoragePaths(
            applicationSupportDirectory: base.appendingPathComponent(storageDirectoryName, isDirectory: true)
        )
    }

    public func ensureDirectories(fileManager: FileManager = .default) throws {
        try fileManager.createDirectory(at: sessionsDirectory, withIntermediateDirectories: true)
        try fileManager.createDirectory(at: logsDirectory, withIntermediateDirectories: true)
        try fileManager.createDirectory(at: temporarySessionsDirectory, withIntermediateDirectories: true)
    }

    public enum StorageError: LocalizedError {
        case applicationSupportUnavailable

        public var errorDescription: String? {
            switch self {
            case .applicationSupportUnavailable:
                "Could not locate the user Application Support directory."
            }
        }
    }
}
