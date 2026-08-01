import Foundation

public final class SessionStore {
    private let sessionsDirectory: URL
    private let fileManager: FileManager

    public init(sessionsDirectory: URL, fileManager: FileManager = .default) {
        self.sessionsDirectory = sessionsDirectory
        self.fileManager = fileManager
    }

    public func listSessions() -> [SessionListItem] {
        guard let files = try? fileManager.contentsOfDirectory(
            at: sessionsDirectory,
            includingPropertiesForKeys: [.contentModificationDateKey, .isRegularFileKey],
            options: [.skipsHiddenFiles]
        ) else {
            return []
        }

        return files
            .filter { $0.pathExtension.lowercased() == "json" }
            .map(loadSessionItem)
            .sorted { lhs, rhs in
                if lhs.modifiedAt == rhs.modifiedAt {
                    return lhs.fileName < rhs.fileName
                }
                return lhs.modifiedAt > rhs.modifiedAt
            }
    }

    private func loadSessionItem(url: URL) -> SessionListItem {
        let modifiedAt = modificationDate(for: url) ?? .distantPast

        do {
            let data = try Data(contentsOf: url)
            let metadata = try SessionMetadata.decode(from: data)
            return SessionListItem(url: url, modifiedAt: modifiedAt, state: .loaded(metadata))
        } catch {
            return SessionListItem(url: url, modifiedAt: modifiedAt, state: .failed(error.localizedDescription))
        }
    }

    private func modificationDate(for url: URL) -> Date? {
        let values = try? url.resourceValues(forKeys: [.contentModificationDateKey])
        return values?.contentModificationDate
    }
}

public enum SessionDeletionValidationError: LocalizedError, Equatable {
    case outsideSessionsDirectory
    case nonJSONSessionFile
    case directoryNotAllowed
    case symbolicLinkNotAllowed
    case notRegularFile

    public var errorDescription: String? {
        switch self {
        case .outsideSessionsDirectory:
            "The selected session is not inside the app sessions directory."
        case .nonJSONSessionFile:
            "Only .json saved session files can be deleted."
        case .directoryNotAllowed:
            "Folders cannot be deleted as saved sessions."
        case .symbolicLinkNotAllowed:
            "Symbolic links cannot be deleted as saved sessions."
        case .notRegularFile:
            "The selected item is not a regular saved session file."
        }
    }
}

public enum SessionDeletionValidator {
    public static func validatedSessionFile(
        _ sessionURL: URL,
        sessionsDirectory: URL
    ) throws -> URL {
        let sessionsDirectory = sessionsDirectory.standardizedFileURL
        let candidate = sessionURL.standardizedFileURL

        guard candidate.deletingLastPathComponent().standardizedFileURL.path == sessionsDirectory.path else {
            throw SessionDeletionValidationError.outsideSessionsDirectory
        }

        guard candidate.pathExtension.lowercased() == "json" else {
            throw SessionDeletionValidationError.nonJSONSessionFile
        }

        let values = try candidate.resourceValues(forKeys: [
            .isDirectoryKey,
            .isRegularFileKey,
            .isSymbolicLinkKey
        ])

        if values.isSymbolicLink == true {
            throw SessionDeletionValidationError.symbolicLinkNotAllowed
        }

        if values.isDirectory == true {
            throw SessionDeletionValidationError.directoryNotAllowed
        }

        guard values.isRegularFile == true else {
            throw SessionDeletionValidationError.notRegularFile
        }

        return candidate
    }
}
