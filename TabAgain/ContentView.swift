import AppKit
import TabAgainCore
import SwiftUI

private struct AppLocalizationEnvironmentKey: EnvironmentKey {
    static let defaultValue = AppLocalization(language: .english)
}

private extension EnvironmentValues {
    var appLocalization: AppLocalization {
        get { self[AppLocalizationEnvironmentKey.self] }
        set { self[AppLocalizationEnvironmentKey.self] = newValue }
    }
}

private enum WorkflowMode: String, CaseIterable, Identifiable {
    case saveWindows
    case openSavedTabs

    var id: String { rawValue }

    func title(using localization: AppLocalization) -> String {
        switch self {
        case .saveWindows:
            localization.text("Save Windows")
        case .openSavedTabs:
            localization.text("Open Saved Tabs")
        }
    }
}

struct ContentView: View {
    @ObservedObject var viewModel: AppViewModel
    @State private var selectedWorkflow: WorkflowMode = .saveWindows

    var body: some View {
        VStack(spacing: 0) {
            HeaderView(
                selectedWorkflow: $selectedWorkflow,
                openSettings: viewModel.presentSettings
            )

            Divider()

            workflowContent
                .padding(16)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            Divider()

            FooterView(
                statusMessage: viewModel.statusMessage,
                isRunning: viewModel.isRunning,
                cancelCurrentOperation: viewModel.cancelCurrentOperation
            )
        }
        .frame(minWidth: 1080, minHeight: 740)
        .sheet(isPresented: $viewModel.isSettingsPresented) {
            SettingsView(viewModel: viewModel, dismiss: viewModel.dismissSettings)
                .frame(width: 680, height: 640)
                .environment(\.appLocalization, viewModel.localization)
        }
        .sheet(item: $viewModel.outputSheet) { sheet in
            OutputSheetView(sheet: sheet) {
                viewModel.outputSheet = nil
            }
            .frame(width: 620, height: 560)
        }
        .environment(\.appLocalization, viewModel.localization)
    }

    @ViewBuilder
    private var workflowContent: some View {
        switch selectedWorkflow {
        case .saveWindows:
            SaveWindowsWorkflowView(viewModel: viewModel)
        case .openSavedTabs:
            OpenSavedTabsWorkflowView(viewModel: viewModel)
        }
    }
}

private struct HeaderView: View {
    @Environment(\.appLocalization) private var localization
    @Binding var selectedWorkflow: WorkflowMode
    let openSettings: () -> Void

    var body: some View {
        HStack(alignment: .center, spacing: 16) {
            VStack(alignment: .leading, spacing: 3) {
                Text("TabAgain")
                    .font(.title2)
                    .fontWeight(.semibold)
                    .lineLimit(1)

                Text(localization.text("Save and reopen your Edge reading windows and tabs."))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            .layoutPriority(1)

            Spacer(minLength: 12)

            WorkflowPickerView(selectedWorkflow: $selectedWorkflow)
                .frame(width: 340)

            Button(localization.text("Settings"), action: openSettings)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }
}

private struct WorkflowPickerView: View {
    @Environment(\.appLocalization) private var localization
    @Binding var selectedWorkflow: WorkflowMode

    var body: some View {
        Picker(localization.text("Workflow"), selection: $selectedWorkflow) {
            ForEach(WorkflowMode.allCases) { mode in
                Text(mode.title(using: localization)).tag(mode)
            }
        }
        .pickerStyle(.segmented)
        .labelsHidden()
    }
}

private struct SaveWindowsWorkflowView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                TextField(localization.text("Session name"), text: $viewModel.sessionName)
                    .textFieldStyle(.roundedBorder)
                    .frame(minWidth: 260, maxWidth: 420)

                Button {
                    viewModel.refreshEdgeWindows()
                } label: {
                    Image(systemName: "arrow.clockwise")
                }
                .help(localization.text("Refresh Edge Windows"))
                .accessibilityLabel(localization.text("Refresh Edge Windows"))
                .disabled(viewModel.isRunning)

                Button {
                    viewModel.selectAllEdgeWindows()
                } label: {
                    Image(systemName: "checkmark.square")
                }
                .help(localization.text("Select All"))
                .accessibilityLabel(localization.text("Select All"))
                .disabled(viewModel.edgeWindows.isEmpty || viewModel.isRunning)

                Button {
                    viewModel.selectNoEdgeWindows()
                } label: {
                    Image(systemName: "square")
                }
                .help(localization.text("Select None"))
                .accessibilityLabel(localization.text("Select None"))
                .disabled(viewModel.edgeWindows.isEmpty || viewModel.isRunning)

                Spacer()

                Text(localization.text("%d selected", viewModel.selectedEdgeWindowIndices.count))
                    .foregroundStyle(.secondary)

                Button(localization.text("Save Selected Windows")) {
                    viewModel.saveCurrentSession()
                }
                .disabled(viewModel.isRunning || viewModel.selectedEdgeWindowIndices.isEmpty)
            }

            EdgeWindowsTableView(viewModel: viewModel)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

private struct EdgeWindowsTableView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel

    var body: some View {
        VStack(spacing: 0) {
            TableHeader(columns: [
                ("", 28),
                (localization.text("Window"), 86),
                (localization.text("Tabs"), 58),
                (localization.text("Active Tab"), nil),
                ("URL", nil)
            ])

            Divider()

            if viewModel.edgeWindows.isEmpty {
                HStack(spacing: 4) {
                    Text(localization.text("No Edge windows loaded. Click"))
                    Image(systemName: "arrow.clockwise")
                        .imageScale(.small)
                        .accessibilityHidden(true)
                    Text(localization.text("to refresh."))
                }
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(
                        localization.text("No Edge windows loaded. Click the refresh icon to refresh.")
                    )
            } else {
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(viewModel.edgeWindows) { edgeWindow in
                            EdgeWindowTableRow(viewModel: viewModel, edgeWindow: edgeWindow)
                            Divider()
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .topLeading)
                }
            }
        }
        .background(Color(nsColor: .textBackgroundColor))
        .clipShape(RoundedRectangle(cornerRadius: 6))
        .overlay {
            RoundedRectangle(cornerRadius: 6)
                .stroke(Color(nsColor: .separatorColor), lineWidth: 1)
        }
    }
}

private struct EdgeWindowTableRow: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    let edgeWindow: EdgeWindowSummary

    var body: some View {
        HStack(spacing: 10) {
            Toggle(
                "",
                isOn: Binding(
                    get: { viewModel.isEdgeWindowSelected(edgeWindow) },
                    set: { viewModel.setEdgeWindow(edgeWindow, isSelected: $0) }
                )
            )
            .labelsHidden()
            .toggleStyle(.checkbox)
            .frame(width: 28)

            Text(localization.text("Window %d", edgeWindow.windowIndex))
                .fontWeight(.medium)
                .frame(width: 86, alignment: .leading)

            Text("\(edgeWindow.tabCount)")
                .foregroundStyle(.secondary)
                .frame(width: 58, alignment: .leading)

            Text(
                edgeWindow.activeTabTitle.isEmpty
                    ? localization.text("Untitled active tab")
                    : edgeWindow.activeTabTitle
            )
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(maxWidth: .infinity, alignment: .leading)

            Text(
                edgeWindow.activeTabURL.isEmpty
                    ? localization.text("No active tab URL")
                    : edgeWindow.activeTabURL
            )
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .truncationMode(.middle)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct OpenSavedTabsWorkflowView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel

    private var selectedTabRestoreDisabled: Bool {
        guard viewModel.selectedSavedTabCount > 0, viewModel.isRunning == false else {
            return true
        }
        if case .loaded = viewModel.selectedSessionDetail {
            return false
        }
        return true
    }

    private var savedTabActionsDisabled: Bool {
        if viewModel.isRunning { return true }
        if case .loaded(let session) = viewModel.selectedSessionDetail {
            return session.allTabIDs.isEmpty
        }
        return true
    }

    private var openAllTabsDisabled: Bool {
        guard viewModel.isRunning == false,
              case .loaded(let session) = viewModel.selectedSessionDetail else {
            return true
        }
        return session.hasSavedTabs == false
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            SessionPickerSection(viewModel: viewModel) {
                Button {
                    viewModel.selectAllSavedTabs()
                } label: {
                    Image(systemName: "checkmark.square")
                }
                .help(localization.text("Select All Tabs"))
                .accessibilityLabel(localization.text("Select All Tabs"))
                .disabled(savedTabActionsDisabled)

                Button {
                    viewModel.selectNoSavedTabs()
                } label: {
                    Image(systemName: "square")
                }
                .help(localization.text("Select None"))
                .accessibilityLabel(localization.text("Select None"))
                .disabled(viewModel.selectedSavedTabCount == 0 || viewModel.isRunning)
            }

            SavedTabsTableView(viewModel: viewModel)
                .frame(maxWidth: .infinity, maxHeight: .infinity)

            HStack {
                Text(localization.text("%d selected", viewModel.selectedSavedTabCount))
                    .foregroundStyle(.secondary)

                Spacer()

                Button(localization.text("Open Selected Tabs")) {
                    viewModel.openSelectedTabs()
                }
                .disabled(selectedTabRestoreDisabled)

                Button(localization.text("Open All Tabs")) {
                    viewModel.openAllTabs()
                }
                .disabled(openAllTabsDisabled)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

private struct SessionPickerSection<TrailingContent: View>: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    @ViewBuilder let trailingContent: () -> TrailingContent

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                SessionPickerView(viewModel: viewModel)
                    .frame(minWidth: 340, maxWidth: .infinity)

                Button {
                    viewModel.refreshSessions()
                } label: {
                    Image(systemName: "arrow.clockwise")
                }
                .help(localization.text("Refresh Saved Sessions"))
                .accessibilityLabel(localization.text("Refresh Saved Sessions"))
                .disabled(viewModel.isRunning)

                DeleteSessionButton(viewModel: viewModel)

                trailingContent()
            }

            CompactSessionSummaryView(session: viewModel.selectedSession)
        }
    }
}

private struct CompactSessionSummaryView: View {
    @Environment(\.appLocalization) private var localization
    let session: SessionListItem?

    var body: some View {
        Text(summaryText)
            .font(.caption)
            .foregroundStyle(summaryColor)
            .lineLimit(1)
            .truncationMode(.middle)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var summaryText: String {
        guard let session else {
            return localization.text("No saved session selected.")
        }

        switch session.state {
        case .loaded(let metadata):
            return CompactSessionSummary.make(from: metadata, localization: localization)
        case .failed(let error):
            return localization.text("Selected session is unreadable: %@", error)
        }
    }

    private var summaryColor: Color {
        if case .failed = session?.state {
            return .red
        }
        return .secondary
    }
}

private struct SessionPickerView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel

    var body: some View {
        HStack(spacing: 8) {
            Text(localization.text("Session"))
                .layoutPriority(1)

            Menu {
                if viewModel.sessions.isEmpty {
                    Text(localization.text("No saved sessions"))
                }

                ForEach(viewModel.sessions) { session in
                    Button {
                        viewModel.selectSession(id: session.id)
                    } label: {
                        if session.id == viewModel.selectedSessionID {
                            Label(session.fileName, systemImage: "checkmark")
                        } else {
                            Text(session.fileName)
                        }
                    }
                }
            } label: {
                HStack(spacing: 8) {
                    Text(selectedSessionName)
                        .lineLimit(1)
                        .truncationMode(.middle)

                    Spacer(minLength: 8)

                    Image(systemName: "chevron.up.chevron.down")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .accessibilityHidden(true)
                }
                .padding(.horizontal, 8)
                .frame(minHeight: 22)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(nsColor: .controlBackgroundColor))
                .clipShape(RoundedRectangle(cornerRadius: 5))
                .overlay {
                    RoundedRectangle(cornerRadius: 5)
                        .stroke(Color(nsColor: .separatorColor), lineWidth: 1)
                }
            }
            .frame(maxWidth: .infinity)
            .menuStyle(.button)
            .buttonStyle(.plain)
            .menuIndicator(.hidden)
            .disabled(viewModel.sessions.isEmpty)
            .accessibilityLabel(localization.text("Session"))
        }
        .frame(maxWidth: .infinity)
    }

    private var selectedSessionName: String {
        viewModel.selectedSession?.fileName ?? localization.text("No saved sessions")
    }
}

private struct DeleteSessionButton: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    @State private var sessionPendingDeletion: SessionListItem?

    var body: some View {
        Button {
            sessionPendingDeletion = viewModel.selectedSession
        } label: {
            Image(systemName: "trash")
        }
        .help(localization.text("Delete Session"))
        .accessibilityLabel(localization.text("Delete Session"))
        .disabled(viewModel.selectedSession == nil || viewModel.isRunning)
        .alert(
            localization.text("Move this saved session to Trash?"),
            isPresented: Binding(
                get: { sessionPendingDeletion != nil },
                set: { isPresented in
                    if isPresented == false {
                        sessionPendingDeletion = nil
                    }
                }
            ),
            presenting: sessionPendingDeletion
        ) { session in
            Button(localization.text("Cancel"), role: .cancel) {
                sessionPendingDeletion = nil
            }

            Button(localization.text("Move to Trash"), role: .destructive) {
                viewModel.moveSessionToTrash(session)
                sessionPendingDeletion = nil
            }
        } message: { session in
            Text(
                localization.text(
                    "This removes %@ from the app. The file will be moved to Trash when possible.",
                    session.fileName
                )
            )
        }
    }
}

private struct SavedTabsTableView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel

    var body: some View {
        VStack(spacing: 0) {
            TableHeader(columns: [
                ("", 28),
                (localization.text("Active"), 62),
                (localization.text("Title"), nil),
                ("URL", nil)
            ])

            Divider()

            switch viewModel.selectedSessionDetail {
            case .none:
                emptyState(localization.text("No session selected."))
            case .failed(let error):
                VStack(spacing: 8) {
                    Text(localization.text("This session's tabs could not be decoded."))
                        .foregroundStyle(.red)
                    Text(error)
                        .font(.system(.caption, design: .monospaced))
                        .foregroundStyle(.secondary)
                        .textSelection(.enabled)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
                .padding()
            case .loaded(let session):
                if session.windows.isEmpty {
                    emptyState(localization.text("This session has no saved windows."))
                } else if session.hasSavedTabs == false {
                    emptyState(localization.text("This session has no saved tabs."))
                } else {
                    ScrollView {
                        LazyVStack(alignment: .leading, spacing: 0) {
                            ForEach(session.windowDisplaySections) { section in
                                SavedWindowTabSectionView(
                                    viewModel: viewModel,
                                    section: section,
                                    showsHeader: session.windowDisplaySections.count > 1
                                )
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .topLeading)
                    }
                }
            }
        }
        .background(Color(nsColor: .textBackgroundColor))
        .clipShape(RoundedRectangle(cornerRadius: 6))
        .overlay {
            RoundedRectangle(cornerRadius: 6)
                .stroke(Color(nsColor: .separatorColor), lineWidth: 1)
        }
    }

    private func emptyState(_ message: String) -> some View {
        Text(message)
            .foregroundStyle(.secondary)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
    }
}

private struct SavedWindowTabSectionView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    let section: SavedWindowDisplaySection
    let showsHeader: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if showsHeader {
                HStack(spacing: 4) {
                    Text(localization.text("Window %d", section.displayNumber))
                        .fontWeight(.semibold)

                    Text(
                        "· \(tabCountText) · \(localization.text("active tab %d", section.activeTabPosition + 1))"
                    )
                        .foregroundStyle(.secondary)
                }
                .font(.caption)
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(nsColor: .controlBackgroundColor))
            }

            ForEach(Array(section.window.tabs.enumerated()), id: \.offset) { tabOffset, tab in
                SavedTabTableRow(
                    viewModel: viewModel,
                    windowPosition: section.windowPosition,
                    tabOffset: tabOffset,
                    tab: tab,
                    isActive: section.activeTabPosition == tabOffset
                )
                Divider()
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var tabCountText: String {
        let count = section.window.tabs.count
        return count == 1
            ? localization.text("1 tab")
            : localization.text("%d tabs", count)
    }
}

private struct SavedTabTableRow: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    let windowPosition: Int
    let tabOffset: Int
    let tab: SavedSessionTab
    let isActive: Bool

    var body: some View {
        let tabID = SavedTabID(windowPosition: windowPosition, tabPosition: tabOffset)

        HStack(spacing: 10) {
            Toggle(
                "",
                isOn: Binding(
                    get: { viewModel.isSavedTabSelected(tabID) },
                    set: { viewModel.setSavedTab(tabID, isSelected: $0) }
                )
            )
            .labelsHidden()
            .toggleStyle(.checkbox)
            .frame(width: 28)

            Text(isActive ? localization.text("Active") : "")
                .foregroundStyle(.secondary)
                .frame(width: 62, alignment: .leading)

            Text(tab.title.isEmpty ? localization.text("Untitled tab") : tab.title)
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(maxWidth: .infinity, alignment: .leading)

            Text(tab.url.isEmpty ? localization.text("No saved URL") : tab.url)
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .truncationMode(.middle)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 10)
        .frame(height: 36)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
    }
}

private struct DelayPicker: View {
    @Environment(\.appLocalization) private var localization
    @Binding var selection: Int

    var body: some View {
        HStack(spacing: 6) {
            Text(localization.text("Delay"))
                .foregroundStyle(.secondary)

            Picker(localization.text("Delay between restored tabs"), selection: $selection) {
                Text("0").tag(0)
                Text("1").tag(1)
                Text("3").tag(3)
                Text("5").tag(5)
            }
            .pickerStyle(.segmented)

            Text(localization.text("sec"))
                .foregroundStyle(.secondary)
        }
    }
}

private struct TableHeader: View {
    let columns: [(String, CGFloat?)]

    var body: some View {
        HStack(spacing: 10) {
            ForEach(Array(columns.enumerated()), id: \.offset) { _, column in
                Text(column.0)
                    .font(.caption)
                    .fontWeight(.medium)
                    .foregroundStyle(.secondary)
                    .frame(width: column.1, alignment: .leading)
                    .frame(maxWidth: column.1 == nil ? .infinity : nil, alignment: .leading)
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(nsColor: .controlBackgroundColor))
    }
}

private struct FooterView: View {
    @Environment(\.appLocalization) private var localization
    let statusMessage: String
    let isRunning: Bool
    let cancelCurrentOperation: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            if isRunning {
                ProgressView()
                    .controlSize(.small)
                    .scaleEffect(0.75)
            }

            Text(statusMessage.isEmpty ? localization.text("Ready.") : statusMessage)
                .foregroundStyle(isRunning ? .secondary : .primary)
                .lineLimit(1)
                .truncationMode(.tail)

            Spacer()

            if isRunning {
                Button(action: cancelCurrentOperation) {
                    Image(systemName: "stop.circle")
                }
                .help(localization.text("Cancel"))
                .accessibilityLabel(localization.text("Cancel"))
            }
        }
        .font(.callout)
        .padding(.horizontal, 16)
        .padding(.vertical, 8)
    }
}

private struct SettingsView: View {
    @Environment(\.appLocalization) private var localization
    @ObservedObject var viewModel: AppViewModel
    let dismiss: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text(localization.text("Settings"))
                    .font(.title2)
                    .fontWeight(.semibold)
                Spacer()
                Button(localization.text("Close"), action: dismiss)
            }

            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    languageSection
                    restoreDefaultsSection
                    storageSection
                    permissionsSection
                    privacySafetySection
                }
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .padding(.trailing, 4)
            }
        }
        .padding(18)
    }

    private var languageSection: some View {
        SettingsSection(title: localization.text("Language")) {
            VStack(alignment: .leading, spacing: 8) {
                Picker(
                    localization.text("Choose Language"),
                    selection: Binding(
                        get: { viewModel.appLanguage },
                        set: { viewModel.setAppLanguage($0) }
                    )
                ) {
                    ForEach(AppLanguage.allCases) { language in
                        Text(localization.languageName(language)).tag(language)
                    }
                }
                .pickerStyle(.menu)

                Text(
                    localization.text(
                        "The app follows the preferred macOS language when Follow System is selected."
                    )
                )
                .font(.caption)
                .foregroundStyle(.secondary)
            }
        }
    }

    private var restoreDefaultsSection: some View {
        SettingsSection(title: localization.text("Restore Defaults")) {
            VStack(alignment: .leading, spacing: 10) {
                Toggle(localization.text("Skip URLs already open"), isOn: Binding(
                    get: { viewModel.skipAlreadyOpen },
                    set: { viewModel.setDefaultSkipAlreadyOpen($0) }
                ))
                .toggleStyle(.checkbox)

                DelayPicker(selection: Binding(
                    get: { viewModel.restoreDelaySeconds },
                    set: { viewModel.setDefaultRestoreDelaySeconds($0) }
                ))
                .frame(width: 340)

                Picker(
                    localization.text("Window placement"),
                    selection: Binding(
                        get: { viewModel.windowPlacement },
                        set: { viewModel.setDefaultWindowPlacement($0) }
                    )
                ) {
                    Text(localization.text("Current screen"))
                        .tag(RestoreCommandArguments.WindowPlacement.currentScreen)
                    Text(localization.text("Saved window positions"))
                        .tag(RestoreCommandArguments.WindowPlacement.savedBounds)
                    Text(localization.text("Main display"))
                        .tag(RestoreCommandArguments.WindowPlacement.mainDisplay)
                }
                .pickerStyle(.menu)

                Text(
                    localization.text(
                        "These defaults are applied to restore actions unless changed in Settings."
                    )
                )
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var storageSection: some View {
        SettingsSection(title: localization.text("Storage")) {
            VStack(alignment: .leading, spacing: 8) {
                pathRow(
                    localization.text("Sessions"),
                    viewModel.storagePaths.sessionsDirectory.path,
                    action: viewModel.revealSessionsFolder
                )
                pathRow(
                    localization.text("Logs"),
                    viewModel.storagePaths.logsDirectory.path,
                    action: viewModel.revealLogsFolder
                )
                pathRow(
                    localization.text("Temporary"),
                    viewModel.storagePaths.temporarySessionsDirectory.path,
                    action: viewModel.revealTemporarySessionsFolder
                )

                Button(localization.text("Clear Temporary Sessions")) {
                    viewModel.clearTemporarySessions()
                }
                .disabled(viewModel.isRunning)
            }
        }
    }

    private var privacySafetySection: some View {
        SettingsSection(title: localization.text("Privacy & Safety")) {
            VStack(alignment: .leading, spacing: 8) {
                Text(
                    localization.text(
                        "Session files, temporary restore files, and logs may contain sensitive URLs, query parameters, page titles, or local file paths."
                    )
                )
                Text(
                    localization.text(
                        "The app does not save cookies, passwords, tokens, localStorage, sessionStorage, browsing history, form contents, Edge profile databases, or authentication state."
                    )
                )
                Text(
                    localization.text(
                        "The app restores URLs only. It cannot bypass Cloudflare, CAPTCHA, MFA, SSO, VPN, proxy, or site risk checks."
                    )
                )
            }
            .foregroundStyle(.secondary)
        }
    }

    private var permissionsSection: some View {
        SettingsSection(title: localization.text("macOS Permissions")) {
            VStack(alignment: .leading, spacing: 8) {
                Text(localization.text("macOS may ask for permission to control Microsoft Edge."))
                    .foregroundStyle(.secondary)
                Button(localization.text("Open Automation Settings")) {
                    viewModel.openAutomationSettings()
                }
            }
        }
    }

    private func pathRow(_ label: String, _ path: String, action: @escaping () -> Void) -> some View {
        HStack(spacing: 8) {
            Text(label)
                .fontWeight(.medium)
                .frame(width: 82, alignment: .leading)

            Text(path)
                .font(.system(.caption, design: .monospaced))
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .truncationMode(.middle)

            Spacer()

            Button(localization.text("Reveal"), action: action)
        }
    }
}

private struct SettingsSection<Content: View>: View {
    let title: String
    @ViewBuilder var content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.headline)
            content
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(nsColor: .controlBackgroundColor))
        .clipShape(RoundedRectangle(cornerRadius: 6))
    }
}

private struct OutputSheetView: View {
    @Environment(\.appLocalization) private var localization
    let sheet: AppOutputSheet
    let dismiss: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(sheet.title)
                    .font(.title3)
                    .fontWeight(.semibold)

                Spacer()

                Button(localization.text("Close"), action: dismiss)
            }

            HStack(spacing: 8) {
                Button(localization.text("Copy Text")) {
                    copyText()
                }
                .disabled(sheet.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)

                Spacer()
            }

            OutputTextView(text: sheet.text)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .padding(16)
    }

    private func copyText() {
        let pasteboard = NSPasteboard.general
        pasteboard.clearContents()
        pasteboard.setString(sheet.text, forType: .string)
    }
}

private struct OutputTextView: View {
    let text: String

    private let bottomAnchor = "output-bottom"

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Text(text.isEmpty ? " " : text)
                        .font(.system(.body, design: .monospaced))
                        .textSelection(.enabled)
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)

                    Color.clear
                        .frame(height: 1)
                        .id(bottomAnchor)
                }
                .padding(8)
            }
            .background(Color(nsColor: .textBackgroundColor))
            .clipShape(RoundedRectangle(cornerRadius: 6))
            .overlay {
                RoundedRectangle(cornerRadius: 6)
                    .stroke(Color(nsColor: .separatorColor), lineWidth: 1)
            }
            .onAppear {
                scrollToBottom(proxy)
            }
            .onChange(of: text) {
                scrollToBottom(proxy)
            }
        }
    }

    private func scrollToBottom(_ proxy: ScrollViewProxy) {
        DispatchQueue.main.async {
            proxy.scrollTo(bottomAnchor, anchor: .bottom)
        }
    }
}
