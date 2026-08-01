import Foundation

public struct SavedTabID: Hashable, Sendable {
    public let windowPosition: Int
    public let tabPosition: Int

    public init(windowPosition: Int, tabPosition: Int) {
        self.windowPosition = windowPosition
        self.tabPosition = tabPosition
    }
}

public struct SavedSession: Codable, Equatable, Sendable {
    public let format: String?
    public let schemaVersion: Int?
    public let app: String?
    public let browser: String?
    public let createdAt: String?
    public let savedAt: String?
    public let macOSVersion: String?
    public let edgeVersion: String?
    public let windowCount: Int?
    public let tabCount: Int?
    public let windows: [SavedSessionWindow]

    public init(
        format: String? = nil,
        schemaVersion: Int? = nil,
        app: String? = nil,
        browser: String? = nil,
        createdAt: String? = nil,
        savedAt: String? = nil,
        macOSVersion: String? = nil,
        edgeVersion: String? = nil,
        windowCount: Int? = nil,
        tabCount: Int? = nil,
        windows: [SavedSessionWindow]
    ) {
        self.format = format
        self.schemaVersion = schemaVersion
        self.app = app
        self.browser = browser
        self.createdAt = createdAt
        self.savedAt = savedAt
        self.macOSVersion = macOSVersion
        self.edgeVersion = edgeVersion
        self.windowCount = windowCount
        self.tabCount = tabCount
        self.windows = windows
    }

    public static func decode(from data: Data) throws -> SavedSession {
        try JSONDecoder().decode(SavedSession.self, from: data)
    }

    public var allTabIDs: [SavedTabID] {
        windows.enumerated().flatMap { windowOffset, window in
            window.tabs.indices.map { tabOffset in
                SavedTabID(windowPosition: windowOffset, tabPosition: tabOffset)
            }
        }
    }

    public var hasSavedTabs: Bool {
        windows.contains { $0.tabs.isEmpty == false }
    }

    public var windowDisplaySections: [SavedWindowDisplaySection] {
        return windows.enumerated().map { windowPosition, window in
            return SavedWindowDisplaySection(
                windowPosition: windowPosition,
                displayNumber: windowPosition + 1,
                window: window
            )
        }
    }

    public func filtered(selectedTabIDs: Set<SavedTabID>, timestamp: String) throws -> SavedSession {
        guard selectedTabIDs.isEmpty == false else {
            throw SelectedTabFilterError.emptySelection
        }

        var filteredWindows: [SavedSessionWindow] = []
        var filteredTabCount = 0

        for (windowOffset, window) in windows.enumerated() {
            let selectedTabPositions = window.tabs.indices.filter { tabOffset in
                selectedTabIDs.contains(SavedTabID(windowPosition: windowOffset, tabPosition: tabOffset))
            }

            guard selectedTabPositions.isEmpty == false else {
                continue
            }

            let originalActivePosition = window.normalizedActiveTabPosition
            let filteredActivePosition = selectedTabPositions.firstIndex(of: originalActivePosition) ?? 0
            let filteredTabs = selectedTabPositions.enumerated().map { filteredOffset, originalTabPosition in
                let tab = window.tabs[originalTabPosition]
                return SavedSessionTab(
                    index: filteredOffset + 1,
                    title: tab.title,
                    url: tab.url,
                    active: filteredOffset == filteredActivePosition
                )
            }

            filteredTabCount += filteredTabs.count
            filteredWindows.append(
                SavedSessionWindow(
                    index: window.index,
                    title: window.title,
                    activeTabIndex: filteredActivePosition + 1,
                    bounds: window.bounds,
                    tabs: filteredTabs
                )
            )
        }

        guard filteredWindows.isEmpty == false else {
            throw SelectedTabFilterError.noMatchingTabs
        }

        return SavedSession(
            format: format ?? "edge-reading-session/v1",
            schemaVersion: schemaVersion ?? 1,
            app: app ?? "Microsoft Edge",
            browser: browser ?? "Microsoft Edge",
            createdAt: timestamp,
            savedAt: timestamp,
            macOSVersion: macOSVersion,
            edgeVersion: edgeVersion,
            windowCount: filteredWindows.count,
            tabCount: filteredTabCount,
            windows: filteredWindows
        )
    }
}

public struct SavedWindowDisplaySection: Identifiable, Equatable, Sendable {
    public let windowPosition: Int
    public let displayNumber: Int
    public let window: SavedSessionWindow

    public var id: Int {
        windowPosition
    }

    public var activeTabPosition: Int {
        window.normalizedActiveTabPosition
    }
}

public struct SavedSessionWindow: Codable, Equatable, Sendable {
    public let index: Int?
    public let title: String?
    public let activeTabIndex: Int?
    public let bounds: [Int]?
    public let tabs: [SavedSessionTab]

    public init(
        index: Int? = nil,
        title: String? = nil,
        activeTabIndex: Int? = nil,
        bounds: [Int]? = nil,
        tabs: [SavedSessionTab]
    ) {
        self.index = index
        self.title = title
        self.activeTabIndex = activeTabIndex
        self.bounds = bounds
        self.tabs = tabs
    }

    public var normalizedActiveTabPosition: Int {
        if let activeTabIndex {
            let activePosition = activeTabIndex - 1
            if tabs.indices.contains(activePosition) {
                return activePosition
            }
        }

        if let activePosition = tabs.firstIndex(where: { $0.active == true }) {
            return activePosition
        }

        return 0
    }
}

public struct SavedSessionTab: Codable, Equatable, Sendable {
    public let index: Int?
    public let title: String
    public let url: String
    public let active: Bool?

    public init(index: Int? = nil, title: String, url: String, active: Bool? = nil) {
        self.index = index
        self.title = title
        self.url = url
        self.active = active
    }
}

public enum SelectedTabFilterError: LocalizedError, Equatable {
    case emptySelection
    case noMatchingTabs

    public var errorDescription: String? {
        switch self {
        case .emptySelection:
            "Select one or more saved tabs first."
        case .noMatchingTabs:
            "The selected saved tabs could not be found in this session."
        }
    }
}

public enum SessionTimestamp {
    public static func currentLocalTimestamp(date: Date = Date(), timeZone: TimeZone = .current) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = timeZone
        formatter.dateFormat = "yyyy-MM-dd'T'HH:mm:ssXXXXX"
        return formatter.string(from: date)
    }
}

public enum TemporarySelectedSessionWriter {
    public static func write(
        session: SavedSession,
        selectedTabIDs: Set<SavedTabID>,
        to directory: URL,
        timestamp: String = SessionTimestamp.currentLocalTimestamp(),
        fileManager: FileManager = .default
    ) throws -> URL {
        try fileManager.createDirectory(at: directory, withIntermediateDirectories: true)

        let filtered = try session.filtered(selectedTabIDs: selectedTabIDs, timestamp: timestamp)
        let outputURL = directory.appendingPathComponent("selected-tabs-\(UUID().uuidString).json")
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        let data = try encoder.encode(filtered)
        try data.write(to: outputURL, options: .atomic)
        return outputURL
    }
}
