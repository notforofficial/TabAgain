import Foundation

public struct SessionMetadata: Decodable, Equatable, Sendable {
    public let schemaVersion: Int?
    public let app: String?
    public let createdAt: String?
    public let savedAt: String?
    public let macOSVersion: String?
    public let edgeVersion: String?
    public let windowCount: Int?
    public let tabCount: Int?

    public var displayCreatedAt: String {
        guard let value = Self.displayValue(createdAt) ?? Self.displayValue(savedAt) else {
            return "Unknown"
        }

        return Self.formattedTimestamp(value)
    }

    private static func displayValue(_ value: String?) -> String? {
        guard let value else { return nil }
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.isEmpty == false else { return nil }
        guard trimmed.lowercased() != "missing value" else { return nil }
        return trimmed
    }

    public static func formattedTimestamp(_ timestamp: String) -> String {
        let trimmed = timestamp.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.isEmpty == false, trimmed.lowercased() != "missing value" else {
            return "Unknown"
        }

        let pattern = #"^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$"#
        guard let regex = try? NSRegularExpression(pattern: pattern) else {
            return trimmed
        }

        let range = NSRange(trimmed.startIndex..<trimmed.endIndex, in: trimmed)
        guard let match = regex.firstMatch(in: trimmed, range: range),
              match.numberOfRanges == 4,
              let dateRange = Range(match.range(at: 1), in: trimmed),
              let timeRange = Range(match.range(at: 2), in: trimmed),
              let offsetRange = Range(match.range(at: 3), in: trimmed)
        else {
            return trimmed
        }

        return "\(trimmed[dateRange]) \(trimmed[timeRange]) \(formatGMTOffset(String(trimmed[offsetRange])))"
    }

    private static func formatGMTOffset(_ offset: String) -> String {
        if offset == "Z" {
            return "GMT+0"
        }

        let sign = offset.first.map(String.init) ?? "+"
        let remainder = String(offset.dropFirst())
        let pieces = remainder.split(separator: ":", omittingEmptySubsequences: false)
        guard pieces.count == 2,
              let hour = Int(pieces[0]),
              let minute = Int(pieces[1])
        else {
            return "GMT\(offset)"
        }

        if minute == 0 {
            return "GMT\(sign)\(hour)"
        }

        return "GMT\(sign)\(hour):\(String(format: "%02d", minute))"
    }

    public init(
        schemaVersion: Int? = nil,
        app: String? = nil,
        createdAt: String? = nil,
        savedAt: String? = nil,
        macOSVersion: String? = nil,
        edgeVersion: String? = nil,
        windowCount: Int? = nil,
        tabCount: Int? = nil
    ) {
        self.schemaVersion = schemaVersion
        self.app = app
        self.createdAt = createdAt
        self.savedAt = savedAt
        self.macOSVersion = macOSVersion
        self.edgeVersion = edgeVersion
        self.windowCount = windowCount
        self.tabCount = tabCount
    }

    public static func decode(from data: Data) throws -> SessionMetadata {
        try JSONDecoder().decode(SessionMetadata.self, from: data)
    }
}

public enum CompactSessionSummary: Sendable {
    public static func make(
        from metadata: SessionMetadata,
        localization: AppLocalization = AppLocalization(language: .english)
    ) -> String {
        let createdAt = metadata.displayCreatedAt == "Unknown"
            ? localization.text("Unknown")
            : metadata.displayCreatedAt
        var segments = [
            createdAt,
            localizedCount(
                metadata.windowCount,
                singular: "%d window",
                plural: "%d windows",
                unknown: "unknown windows",
                localization: localization
            ),
            localizedCount(
                metadata.tabCount,
                singular: "%d tab",
                plural: "%d tabs",
                unknown: "unknown tabs",
                localization: localization
            )
        ]

        if let edgeVersion = displayValue(metadata.edgeVersion) {
            segments.append("Edge \(edgeVersion)")
        }

        if let macOSVersion = displayMacOSVersion(metadata.macOSVersion) {
            segments.append("macOS \(macOSVersion)")
        }

        return segments.joined(separator: " · ")
    }

    public static func displayMacOSVersion(_ value: String?) -> String? {
        guard let value = displayValue(value) else { return nil }
        let normalized = value
            .replacingOccurrences(of: "（", with: "(")
            .replacingOccurrences(of: "）", with: ")")

        if let versionNumber = firstMatch(in: normalized, pattern: #"(?<![A-Za-z0-9])(\d+(?:\.\d+)+)(?![A-Za-z0-9])"#) {
            return versionNumber
        }

        let withoutBuildParentheses = removingMatches(
            from: normalized,
            pattern: #"\s*\([^)]*(?:build|版号|[0-9]+[A-Za-z][0-9A-Za-z]*)[^)]*\)"#,
            options: [.caseInsensitive]
        )

        let cleaned = removingMatches(
            from: withoutBuildParentheses,
            pattern: #"^\s*(?:macOS|Version|版本)\s*"#,
            options: [.caseInsensitive]
        )
        .trimmingCharacters(in: .whitespacesAndNewlines)

        guard cleaned.isEmpty == false else { return nil }
        guard firstMatch(in: cleaned, pattern: #"\b[0-9]+[A-Za-z][0-9A-Za-z]*\b"#) == nil else {
            return nil
        }

        return cleaned
    }

    private static func localizedCount(
        _ count: Int?,
        singular: String,
        plural: String,
        unknown: String,
        localization: AppLocalization
    ) -> String {
        guard let count else {
            return localization.text(unknown)
        }

        return localization.text(count == 1 ? singular : plural, count)
    }

    private static func displayValue(_ value: String?) -> String? {
        guard let value else { return nil }
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.isEmpty == false else { return nil }
        guard trimmed.lowercased() != "missing value" else { return nil }
        return trimmed
    }

    private static func firstMatch(in value: String, pattern: String) -> String? {
        guard let regex = try? NSRegularExpression(pattern: pattern) else {
            return nil
        }

        let range = NSRange(value.startIndex..<value.endIndex, in: value)
        guard let match = regex.firstMatch(in: value, range: range) else {
            return nil
        }

        let targetRange = match.numberOfRanges > 1 ? match.range(at: 1) : match.range(at: 0)
        guard let swiftRange = Range(targetRange, in: value) else {
            return nil
        }

        return String(value[swiftRange])
    }

    private static func removingMatches(
        from value: String,
        pattern: String,
        options: NSRegularExpression.Options = []
    ) -> String {
        guard let regex = try? NSRegularExpression(pattern: pattern, options: options) else {
            return value
        }

        let range = NSRange(value.startIndex..<value.endIndex, in: value)
        return regex.stringByReplacingMatches(in: value, range: range, withTemplate: "")
    }
}

public enum SessionLoadState: Equatable, Sendable {
    case loaded(SessionMetadata)
    case failed(String)
}

public struct SessionListItem: Identifiable, Equatable, Sendable {
    public let id: String
    public let url: URL
    public let fileName: String
    public let modifiedAt: Date
    public let state: SessionLoadState

    public init(url: URL, modifiedAt: Date, state: SessionLoadState) {
        self.id = url.path
        self.url = url
        self.fileName = url.lastPathComponent
        self.modifiedAt = modifiedAt
        self.state = state
    }
}

public struct EdgeWindowList: Decodable, Equatable, Sendable {
    public let app: String
    public let windowCount: Int
    public let windows: [EdgeWindowSummary]

    public init(app: String, windowCount: Int, windows: [EdgeWindowSummary]) {
        self.app = app
        self.windowCount = windowCount
        self.windows = windows
    }

    public static func decode(from data: Data) throws -> EdgeWindowList {
        try JSONDecoder().decode(EdgeWindowList.self, from: data)
    }
}

public struct EdgeWindowSummary: Identifiable, Decodable, Equatable, Sendable {
    public let windowIndex: Int
    public let windowID: String?
    public let tabCount: Int
    public let activeTabIndex: Int
    public let activeTabTitle: String
    public let activeTabURL: String
    public let bounds: [Int]?

    public var id: Int {
        windowIndex
    }

    public init(
        windowIndex: Int,
        windowID: String? = nil,
        tabCount: Int,
        activeTabIndex: Int,
        activeTabTitle: String,
        activeTabURL: String,
        bounds: [Int]? = nil
    ) {
        self.windowIndex = windowIndex
        self.windowID = windowID
        self.tabCount = tabCount
        self.activeTabIndex = activeTabIndex
        self.activeTabTitle = activeTabTitle
        self.activeTabURL = activeTabURL
        self.bounds = bounds
    }
}

public enum SaveCommandArguments {
    public static func build(selectedWindows: [EdgeWindowSummary], sessionName: String) -> [String] {
        let sortedWindows = selectedWindows.sorted { $0.windowIndex < $1.windowIndex }
        let stableIDs = sortedWindows.compactMap { window -> String? in
            guard let windowID = window.windowID?.trimmingCharacters(in: .whitespacesAndNewlines),
                  windowID.isEmpty == false else {
                return nil
            }
            return windowID
        }

        var arguments: [String]
        if sortedWindows.isEmpty == false, stableIDs.count == sortedWindows.count {
            arguments = stableIDs.flatMap { ["--window-id", $0] }
        } else {
            arguments = selectedWindowArguments(sortedWindows.map(\.windowIndex))
        }

        appendSessionName(sessionName, to: &arguments)
        return arguments
    }

    public static func build(selectedWindowIndices: Set<Int>, sessionName: String) -> [String] {
        let selected = selectedWindowIndices.sorted()
        var arguments = selectedWindowArguments(selected)
        appendSessionName(sessionName, to: &arguments)

        return arguments
    }

    private static func selectedWindowArguments(_ selected: [Int]) -> [String] {
        guard selected.isEmpty == false else { return [] }
        return ["--windows", selected.map(String.init).joined(separator: ",")]
    }

    private static func appendSessionName(_ sessionName: String, to arguments: inout [String]) {
        let trimmedName = sessionName.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmedName.isEmpty == false {
            arguments.append(trimmedName)
        }
    }
}

public enum RestoreCommandArguments {
    public enum WindowPlacement: String, CaseIterable, Sendable {
        case currentScreen = "current-screen"
        case savedBounds = "saved-bounds"
        case mainDisplay = "main-display"

        public init?(argumentValue: String) {
            self.init(rawValue: argumentValue)
        }
    }

    public static func build(
        sessionPath: String,
        dryRun: Bool = false,
        skipAlreadyOpen: Bool,
        windowPlacement: WindowPlacement = .currentScreen,
        activeTabsOnly: Bool,
        delaySeconds: Int
    ) -> [String] {
        build(
            sessionPath: sessionPath,
            dryRun: dryRun,
            skipAlreadyOpen: skipAlreadyOpen,
            windowPlacement: windowPlacement,
            activeTabsOnly: activeTabsOnly,
            delaySeconds: delaySeconds,
            includeActiveOnly: true
        )
    }

    public static func buildForSelectedTabs(
        sessionPath: String,
        dryRun: Bool = false,
        skipAlreadyOpen: Bool,
        windowPlacement: WindowPlacement = .currentScreen,
        delaySeconds: Int
    ) -> [String] {
        build(
            sessionPath: sessionPath,
            dryRun: dryRun,
            skipAlreadyOpen: skipAlreadyOpen,
            windowPlacement: windowPlacement,
            activeTabsOnly: false,
            delaySeconds: delaySeconds,
            includeActiveOnly: false
        )
    }

    public static func buildForAllTabs(
        sessionPath: String,
        skipAlreadyOpen: Bool,
        windowPlacement: WindowPlacement = .currentScreen,
        delaySeconds: Int
    ) -> [String] {
        build(
            sessionPath: sessionPath,
            dryRun: false,
            skipAlreadyOpen: skipAlreadyOpen,
            windowPlacement: windowPlacement,
            activeTabsOnly: false,
            delaySeconds: delaySeconds,
            includeActiveOnly: false
        )
    }

    private static func build(
        sessionPath: String,
        dryRun: Bool,
        skipAlreadyOpen: Bool,
        windowPlacement: WindowPlacement,
        activeTabsOnly: Bool,
        delaySeconds: Int,
        includeActiveOnly: Bool
    ) -> [String] {
        var arguments: [String] = []

        if dryRun {
            arguments.append("--dry-run")
        }
        if skipAlreadyOpen {
            arguments.append("--dedupe")
        }
        arguments.append("--window-placement")
        arguments.append(windowPlacement.rawValue)
        if includeActiveOnly && activeTabsOnly {
            arguments.append("--active-only")
        }
        arguments.append("--delay")
        arguments.append(String(max(0, delaySeconds)))
        arguments.append(sessionPath)

        return arguments
    }
}

public struct RestoreOutputSummary: Equatable, Sendable {
    public let restoredTabs: Int
    public let totalTabs: Int
    public let restoredWindows: Int
    public let skippedDuplicates: Int

    public init(restoredTabs: Int, totalTabs: Int, restoredWindows: Int, skippedDuplicates: Int) {
        self.restoredTabs = restoredTabs
        self.totalTabs = totalTabs
        self.restoredWindows = restoredWindows
        self.skippedDuplicates = skippedDuplicates
    }

    public static func parse(_ output: String) -> RestoreOutputSummary? {
        let restorePattern = #"Restored\s+(\d+)/(\d+)\s+tabs\s+into\s+(\d+)\s+new window\(s\)\."#
        guard let restoreMatch = firstMatch(in: output, pattern: restorePattern),
              restoreMatch.count == 3,
              let restoredTabs = Int(restoreMatch[0]),
              let totalTabs = Int(restoreMatch[1]),
              let restoredWindows = Int(restoreMatch[2]) else {
            return nil
        }

        let duplicatePattern = #"Skipped duplicates:\s+(\d+)"#
        let skippedDuplicates = firstMatch(in: output, pattern: duplicatePattern)
            .flatMap(\.first)
            .flatMap(Int.init) ?? 0

        return RestoreOutputSummary(
            restoredTabs: restoredTabs,
            totalTabs: totalTabs,
            restoredWindows: restoredWindows,
            skippedDuplicates: skippedDuplicates
        )
    }

    public func statusMessage(verb: String) -> String {
        var message = "\(verb) \(restoredTabs)/\(totalTabs) tab(s) in \(restoredWindows) window(s)."
        if skippedDuplicates > 0 {
            message += " Skipped \(skippedDuplicates) duplicate(s)."
        }
        return message
    }

    private static func firstMatch(in value: String, pattern: String) -> [String]? {
        guard let regex = try? NSRegularExpression(pattern: pattern) else { return nil }
        let range = NSRange(value.startIndex..<value.endIndex, in: value)
        guard let match = regex.firstMatch(in: value, range: range) else { return nil }

        return (1..<match.numberOfRanges).compactMap { captureIndex in
            guard let captureRange = Range(match.range(at: captureIndex), in: value) else { return nil }
            return String(value[captureRange])
        }
    }
}
