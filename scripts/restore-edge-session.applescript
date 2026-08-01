use framework "Foundation"
use framework "AppKit"
use scripting additions

on valueAsText(obj, fallback)
	try
		if obj is missing value then return fallback
		return obj as text
	on error
		return fallback
	end try
end valueAsText

on valueAsInteger(obj, fallback)
	try
		if obj is missing value then return fallback
		return obj as integer
	on error
		return fallback
	end try
end valueAsInteger

on nonNegativeIntegerFromText(valueText)
	set numberText to valueText as text
	if numberText is "" then error "--delay requires a non-negative integer number of seconds."
	repeat with charIndex from 1 to (length of numberText)
		set digitText to character charIndex of numberText
		if digitText is not in "0123456789" then error "--delay requires a non-negative integer number of seconds."
	end repeat
	try
		return numberText as integer
	on error
		error "--delay requires a valid non-negative integer number of seconds."
	end try
end nonNegativeIntegerFromText

on validWindowPlacement(valueText)
	set placementText to valueText as text
	if placementText is "current-screen" then return placementText
	if placementText is "saved-bounds" then return placementText
	if placementText is "main-display" then return placementText
	error "--window-placement must be one of: current-screen, saved-bounds, main-display."
end validWindowPlacement

on boolText(flag)
	if flag then return "yes"
	return "no"
end boolText

on startsWithText(theText, prefixText)
	set nsText to current application's NSString's stringWithString:(theText as text)
	return (nsText's hasPrefix:(prefixText as text)) as boolean
end startsWithText

on normalizeURL(rawURL)
	set urlText to rawURL as text
	set trimmedURL to ((current application's NSString's stringWithString:urlText)'s stringByTrimmingCharactersInSet:(current application's NSCharacterSet's whitespaceAndNewlineCharacterSet())) as text
	if trimmedURL is "" then return "edge://newtab/"
	set lowerURL to ((current application's NSString's stringWithString:trimmedURL)'s lowercaseString()) as text
	if my startsWithText(lowerURL, "javascript:") then return "edge://newtab/"
	if my startsWithText(lowerURL, "data:") then return "edge://newtab/"
	return trimmedURL
end normalizeURL

on objectCount(obj)
	try
		return (obj's |count|()) as integer
	on error
		return -1
	end try
end objectCount

on boundsListFromJSONArray(boundsArray)
	try
		if boundsArray is missing value then return missing value
		if (my objectCount(boundsArray)) is not 4 then return missing value
		return {((boundsArray's objectAtIndex:0) as integer), ((boundsArray's objectAtIndex:1) as integer), ((boundsArray's objectAtIndex:2) as integer), ((boundsArray's objectAtIndex:3) as integer)}
	on error
		return missing value
	end try
end boundsListFromJSONArray

on mainScreenBounds()
	try
		set screenFrame to (current application's NSScreen's mainScreen()'s frame())
		set screenWidth to (screenFrame's |size|'s width) as integer
		set screenHeight to (screenFrame's |size|'s height) as integer
		return {0, 24, screenWidth, screenHeight}
	on error
		return {0, 24, 1440, 900}
	end try
end mainScreenBounds

on minInteger(a, b)
	if a is less than b then return a
	return b
end minInteger

on maxInteger(a, b)
	if a is greater than b then return a
	return b
end maxInteger

on screenBoundsList()
	set boundsList to {}
	try
		set mainFrame to (current application's NSScreen's mainScreen()'s frame())
		set mainHeight to (mainFrame's |size|'s height) as integer
		set screenArray to current application's NSScreen's screens()
		repeat with screenObject in screenArray
			set screenFrame to screenObject's frame()
			set screenLeft to (screenFrame's origin's x) as integer
			set screenBottomOrigin to (screenFrame's origin's y) as integer
			set screenWidth to (screenFrame's |size|'s width) as integer
			set screenHeight to (screenFrame's |size|'s height) as integer
			set screenTop to mainHeight - (screenBottomOrigin + screenHeight)
			set screenBottom to screenTop + screenHeight
			set end of boundsList to {screenLeft, screenTop, screenLeft + screenWidth, screenBottom}
		end repeat
	on error
		set end of boundsList to my mainScreenBounds()
	end try
	return boundsList
end screenBoundsList

on boundsAreValid(savedBounds)
	if savedBounds is missing value then return missing value
	
	set {savedLeft, savedTop, savedRight, savedBottom} to savedBounds
	set savedWidth to savedRight - savedLeft
	set savedHeight to savedBottom - savedTop
	if savedWidth is less than 320 then return false
	if savedHeight is less than 240 then return false
	return true
end boundsAreValid

on boundsIntersect(firstBounds, secondBounds)
	set {leftA, topA, rightA, bottomA} to firstBounds
	set {leftB, topB, rightB, bottomB} to secondBounds
	set overlapLeft to my maxInteger(leftA, leftB)
	set overlapTop to my maxInteger(topA, topB)
	set overlapRight to my minInteger(rightA, rightB)
	set overlapBottom to my minInteger(bottomA, bottomB)
	if (overlapRight - overlapLeft) is less than 120 then return false
	if (overlapBottom - overlapTop) is less than 120 then return false
	return true
end boundsIntersect

on boundsAreVisible(savedBounds)
	if my boundsAreValid(savedBounds) is not true then return false
	set availableScreens to my screenBoundsList()
	repeat with screenBounds in availableScreens
		if my boundsIntersect(savedBounds, screenBounds as list) then return true
	end repeat
	return false
end boundsAreVisible

on clampedBounds(savedBounds)
	set {screenLeft, screenTop, screenRight, screenBottom} to my mainScreenBounds()
	if savedBounds is missing value then
		set margin to 40
		set availableWidth to screenRight - screenLeft - (margin * 2)
		set availableHeight to screenBottom - screenTop - (margin * 2)
		set defaultWidth to my minInteger(900, availableWidth)
		set defaultHeight to my minInteger(700, availableHeight)
		set defaultWidth to my maxInteger(320, defaultWidth)
		set defaultHeight to my maxInteger(240, defaultHeight)
		return {screenLeft + margin, screenTop + margin, screenLeft + margin + defaultWidth, screenTop + margin + defaultHeight}
	end if

	set {savedLeft, savedTop, savedRight, savedBottom} to savedBounds
	
	set savedWidth to savedRight - savedLeft
	set savedHeight to savedBottom - savedTop
	if savedWidth is less than 320 then set savedWidth to 900
	if savedHeight is less than 240 then set savedHeight to 700
	
	set margin to 40
	set maxWidth to screenRight - screenLeft - (margin * 2)
	set maxHeight to screenBottom - screenTop - (margin * 2)
	if maxWidth is less than 320 then set maxWidth to 900
	if maxHeight is less than 240 then set maxHeight to 700
	
	set finalWidth to my minInteger(savedWidth, maxWidth)
	set finalHeight to my minInteger(savedHeight, maxHeight)
	
	set finalLeft to savedLeft
	set finalTop to savedTop
	
	if finalLeft is less than (screenLeft + margin) then set finalLeft to screenLeft + margin
	if finalTop is less than (screenTop + margin) then set finalTop to screenTop + margin
	if (finalLeft + finalWidth) is greater than (screenRight - margin) then set finalLeft to screenRight - margin - finalWidth
	if (finalTop + finalHeight) is greater than (screenBottom - margin) then set finalTop to screenBottom - margin - finalHeight
	
	if finalLeft is less than screenLeft then set finalLeft to screenLeft
	if finalTop is less than screenTop then set finalTop to screenTop
	
	return {finalLeft, finalTop, finalLeft + finalWidth, finalTop + finalHeight}
end clampedBounds

on addFailure(failures, windowIndex, tabIndex, tabURL, reasonText)
	set failureLine to "Window " & windowIndex & " Tab " & tabIndex & ": " & reasonText
	if tabURL is not "" then set failureLine to failureLine & " (" & tabURL & ")"
	set end of failures to failureLine
	return failures
end addFailure

on loadSession(inputPath)
	set jsonData to current application's NSData's dataWithContentsOfFile:inputPath
	if jsonData is missing value then error "Could not read session JSON: " & inputPath
	
	set rootDict to current application's NSJSONSerialization's JSONObjectWithData:jsonData options:0 |error|:(missing value)
	if rootDict is missing value then error "Could not parse session JSON. Make sure this is a valid JSON file: " & inputPath
	
	return rootDict
end loadSession

on validateSession(rootDict)
	try
		set windowsArray to rootDict's objectForKey:"windows"
	on error
		error "Invalid session file: top-level JSON must be an object with a windows array."
	end try
	if windowsArray is missing value then error "Invalid session file: missing top-level windows array."
	
	set windowTotal to my objectCount(windowsArray)
	if windowTotal is less than 0 then error "Invalid session file: windows must be an array."
	
	set totalTabs to 0
	set firstURL to ""
	set lastURL to ""
	set activeTabs to 0
	
	repeat with zeroWindowIndex from 0 to (windowTotal - 1)
		set windowDict to windowsArray's objectAtIndex:zeroWindowIndex
		try
			set tabsArray to windowDict's objectForKey:"tabs"
		on error
			error "Invalid session file: window " & (zeroWindowIndex + 1) & " must be an object."
		end try
		if tabsArray is missing value then error "Invalid session file: window " & (zeroWindowIndex + 1) & " is missing tabs."
		
		set tabTotal to my objectCount(tabsArray)
		if tabTotal is less than 0 then error "Invalid session file: tabs in window " & (zeroWindowIndex + 1) & " must be an array."
		
		set activeIndex to my valueAsInteger((windowDict's objectForKey:"activeTabIndex"), 1)
		if tabTotal is greater than 0 then set activeTabs to activeTabs + 1
		
		repeat with zeroTabIndex from 0 to (tabTotal - 1)
			set tabDict to tabsArray's objectAtIndex:zeroTabIndex
			try
				set urlObject to tabDict's objectForKey:"url"
			on error
				error "Invalid session file: tab " & (zeroTabIndex + 1) & " in window " & (zeroWindowIndex + 1) & " must be an object."
			end try
			if urlObject is missing value then error "Invalid session file: tab " & (zeroTabIndex + 1) & " in window " & (zeroWindowIndex + 1) & " is missing url."
			set rawURL to my valueAsText(urlObject, "")
			
			set normalizedURL to my normalizeURL(rawURL)
			if firstURL is "" then set firstURL to normalizedURL
			set lastURL to normalizedURL
			set totalTabs to totalTabs + 1
		end repeat
		
		if activeIndex is less than 1 then error "Invalid session file: activeTabIndex in window " & (zeroWindowIndex + 1) & " must be >= 1."
		if (tabTotal is greater than 0) and (activeIndex is greater than tabTotal) then error "Invalid session file: activeTabIndex in window " & (zeroWindowIndex + 1) & " is larger than its tab count."
	end repeat
	
	return {windowTotal, totalTabs, activeTabs, firstURL, lastURL}
end validateSession

on summaryText(inputPath, rootDict, stats)
	set {windowTotal, totalTabs, activeTabs, firstURL, lastURL} to stats
	set createdAt to my valueAsText((rootDict's objectForKey:"createdAt"), my valueAsText((rootDict's objectForKey:"savedAt"), "unknown"))
	set schemaVersion to my valueAsText((rootDict's objectForKey:"schemaVersion"), "unknown")
	set edgeVersion to my valueAsText((rootDict's objectForKey:"edgeVersion"), "unknown")
	set macOSVersion to my valueAsText((rootDict's objectForKey:"macOSVersion"), "unknown")
	
	return "Will restore:" & linefeed & ¬
		"- File: " & inputPath & linefeed & ¬
		"- Schema version: " & schemaVersion & linefeed & ¬
		"- Created at: " & createdAt & linefeed & ¬
		"- Saved on macOS: " & macOSVersion & linefeed & ¬
		"- Saved with Edge: " & edgeVersion & linefeed & ¬
		"- Windows: " & windowTotal & linefeed & ¬
		"- Tabs: " & totalTabs & linefeed & ¬
		"- Active tabs: " & activeTabs & linefeed & ¬
		"- First URL: " & firstURL & linefeed & ¬
		"- Last URL: " & lastURL
end summaryText

on backgroundSkipText(rootDict, activeOnly)
	if activeOnly is false then return ""
	
	set windowsArray to rootDict's objectForKey:"windows"
	set windowTotal to (windowsArray's |count|()) as integer
	set skippedLines to {}
	set skippedCount to 0
	
	repeat with zeroWindowIndex from 0 to (windowTotal - 1)
		set windowDict to windowsArray's objectAtIndex:zeroWindowIndex
		set tabsArray to windowDict's objectForKey:"tabs"
		set tabTotal to my objectCount(tabsArray)
		set activeIndex to my valueAsInteger((windowDict's objectForKey:"activeTabIndex"), 1)
		
		repeat with zeroTabIndex from 0 to (tabTotal - 1)
			set savedTabIndex to zeroTabIndex + 1
			if savedTabIndex is not activeIndex then
				set tabDict to tabsArray's objectAtIndex:zeroTabIndex
				set rawURL to my valueAsText((tabDict's objectForKey:"url"), "")
				set normalizedURL to my normalizeURL(rawURL)
				set skippedCount to skippedCount + 1
				set end of skippedLines to "- Window " & (zeroWindowIndex + 1) & " Tab " & savedTabIndex & ": " & normalizedURL
			end if
		end repeat
	end repeat
	
	if skippedCount is 0 then return linefeed & "Background tabs skipped: 0"
	
	set outputText to linefeed & "Background tabs skipped: " & skippedCount & linefeed & "Skipped background URLs:" & linefeed
	repeat with skippedLine in skippedLines
		set outputText to outputText & (skippedLine as text) & linefeed
	end repeat
	return outputText
end backgroundSkipText

on tabSummary(rootDict, stats)
	set {windowTotal, totalTabs, activeTabs, firstURL, lastURL} to stats
	set createdAt to my valueAsText((rootDict's objectForKey:"createdAt"), my valueAsText((rootDict's objectForKey:"savedAt"), "unknown"))
	return createdAt & tab & windowTotal & tab & totalTabs & tab & firstURL
end tabSummary

on collectExistingURLs()
	set existingURLs to current application's NSMutableSet's alloc()'s init()
	try
		if application "/Applications/Microsoft Edge.app" is running then
			tell application "/Applications/Microsoft Edge.app"
				repeat with edgeWindow in windows
					repeat with edgeTab in tabs of edgeWindow
						try
							set tabURL to URL of edgeTab as text
							if tabURL is not "" then (existingURLs's addObject:tabURL)
						end try
					end repeat
				end repeat
			end tell
		end if
	end try
	return existingURLs
end collectExistingURLs

on restoreSession(inputPath, rootDict, windowPlacement, dedupeURLs, activeOnly, delaySeconds)
	set stats to my validateSession(rootDict)
	set {windowTotal, totalTabs, activeTabs, firstURL, lastURL} to stats
	set windowsArray to rootDict's objectForKey:"windows"
	set existingURLs to current application's NSMutableSet's alloc()'s init()
	if dedupeURLs then set existingURLs to my collectExistingURLs()
	
	set restoredWindows to 0
	set restoredTabs to 0
	set skippedDuplicates to 0
	set skippedBackground to 0
	set skippedBackgroundLines to {}
	set placementNotes to {}
	set failures to {}
	
	tell application "/Applications/Microsoft Edge.app" to activate
	delay 0.4
	
	repeat with zeroWindowIndex from 0 to (windowTotal - 1)
		set windowDict to windowsArray's objectAtIndex:zeroWindowIndex
		set tabsArray to windowDict's objectForKey:"tabs"
		set tabTotal to my objectCount(tabsArray)
		if tabTotal is greater than 0 then
			set activeIndex to my valueAsInteger((windowDict's objectForKey:"activeTabIndex"), 1)
			set savedBounds to my boundsListFromJSONArray(windowDict's objectForKey:"bounds")
			set safeBounds to missing value
			if windowPlacement is "main-display" then
				if savedBounds is missing value then set end of placementNotes to "Window " & (zeroWindowIndex + 1) & ": no saved bounds; using default bounds on the main display."
				set safeBounds to my clampedBounds(savedBounds)
			else if windowPlacement is "saved-bounds" then
				if savedBounds is missing value then
					set end of placementNotes to "Window " & (zeroWindowIndex + 1) & ": no saved bounds; using current screen."
				else if my boundsAreValid(savedBounds) is not true then
					set end of placementNotes to "Window " & (zeroWindowIndex + 1) & ": saved bounds are too small or invalid; using current screen."
				else if my boundsAreVisible(savedBounds) then
					set safeBounds to savedBounds
				else
					set end of placementNotes to "Window " & (zeroWindowIndex + 1) & ": saved bounds are not visible on the current display arrangement; using current screen."
				end if
			end if

			set restoredWindow to missing value
			set createdWindow to false
			set restoredTabIndex to 0
			set activeRestoredIndex to 1

			repeat with zeroTabIndex from 0 to (tabTotal - 1)
				set tabDict to tabsArray's objectAtIndex:zeroTabIndex
				set rawURL to my valueAsText((tabDict's objectForKey:"url"), "")
				set normalizedURL to my normalizeURL(rawURL)
				set savedTabIndex to zeroTabIndex + 1
				set attemptedNewWindow to false
				set attemptedTab to missing value

				if activeOnly and savedTabIndex is not activeIndex then
					set skippedBackground to skippedBackground + 1
					set end of skippedBackgroundLines to "Window " & (zeroWindowIndex + 1) & " Tab " & savedTabIndex & ": " & normalizedURL
				else if dedupeURLs and ((existingURLs's containsObject:normalizedURL) as boolean) then
					set skippedDuplicates to skippedDuplicates + 1
				else
					try
						if (delaySeconds is greater than 0) and (restoredTabs is greater than 0) then delay delaySeconds
						tell application "/Applications/Microsoft Edge.app"
							if createdWindow is false then
								set restoredWindow to make new window
								set attemptedNewWindow to true
								delay 0.15
								set URL of active tab of restoredWindow to normalizedURL
								set createdWindow to true
								set restoredWindows to restoredWindows + 1
							else
								tell restoredWindow
									set restoredTab to make new tab at end of tabs
									set attemptedTab to restoredTab
									set URL of restoredTab to normalizedURL
								end tell
							end if
						end tell
						set restoredTabs to restoredTabs + 1
						set restoredTabIndex to restoredTabIndex + 1
						if savedTabIndex is activeIndex then set activeRestoredIndex to restoredTabIndex
						if dedupeURLs then (existingURLs's addObject:normalizedURL)
					on error errorMessage number errorNumber
						set cleanupMessage to ""
						try
							tell application "/Applications/Microsoft Edge.app"
								if attemptedNewWindow and restoredWindow is not missing value then
									close restoredWindow
									set restoredWindow to missing value
									set createdWindow to false
								else if attemptedTab is not missing value then
									delete attemptedTab
								end if
							end tell
						on error cleanupError
							set cleanupMessage to " Could not remove the blank restore target: " & cleanupError
						end try
						set failures to my addFailure(failures, zeroWindowIndex + 1, savedTabIndex, normalizedURL, errorMessage & cleanupMessage)
					end try
				end if
			end repeat
			
			if createdWindow then
				tell application "/Applications/Microsoft Edge.app"
					try
						set active tab index of restoredWindow to activeRestoredIndex
					end try
					if safeBounds is not missing value then
						try
							set bounds of restoredWindow to safeBounds
						on error errorMessage number errorNumber
							set failures to my addFailure(failures, zeroWindowIndex + 1, 0, "", "Could not restore window bounds: " & errorMessage)
						end try
					end if
				end tell
			end if
		end if
	end repeat
	
	set outputText to "Restored " & restoredTabs & "/" & totalTabs & " tabs into " & restoredWindows & " new window(s)."
	set outputText to outputText & linefeed & "Window placement: " & windowPlacement
	if activeOnly then set outputText to outputText & linefeed & "Active tabs only: yes"
	if delaySeconds is greater than 0 then set outputText to outputText & linefeed & "Delay between restored tabs: " & delaySeconds & " second(s)"
	if (count of placementNotes) is greater than 0 then
		set outputText to outputText & linefeed & "Window placement notes:" & linefeed
		repeat with placementNote in placementNotes
			set outputText to outputText & "- " & (placementNote as text) & linefeed
		end repeat
	end if
	if skippedBackground is greater than 0 then
		set outputText to outputText & linefeed & "Skipped background tabs: " & skippedBackground & linefeed & "Skipped background URLs:" & linefeed
		repeat with skippedLine in skippedBackgroundLines
			set outputText to outputText & "- " & (skippedLine as text) & linefeed
		end repeat
	end if
	if skippedDuplicates is greater than 0 then set outputText to outputText & linefeed & "Skipped duplicates: " & skippedDuplicates
	if (count of failures) is greater than 0 then
		set outputText to outputText & linefeed & "Failed:" & linefeed
		repeat with failureLine in failures
			set outputText to outputText & "- " & (failureLine as text) & linefeed
		end repeat
	end if
	return outputText
end restoreSession

on run argv
	if (count of argv) is less than 1 then
		error "Usage: osascript restore-edge-session.applescript [--dry-run] [--dedupe] [--window-placement current-screen|saved-bounds|main-display] [--ignore-bounds] [--active-only] [--delay seconds] [--summary] /path/to/session.json"
	end if
	
	set dryRun to false
	set dedupeURLs to false
	set windowPlacement to "current-screen"
	set windowPlacementWasExplicit to false
	set ignoreBoundsAlias to false
	set activeOnly to false
	set delaySeconds to 0
	set summaryMode to false
	set inputPath to missing value
	set argIndex to 1
	
	repeat while argIndex ≤ (count of argv)
		set argText to item argIndex of argv as text
		if argText is "--dry-run" then
			set dryRun to true
			set argIndex to argIndex + 1
		else if argText is "--dedupe" then
			set dedupeURLs to true
			set argIndex to argIndex + 1
		else if argText is "--ignore-bounds" then
			set ignoreBoundsAlias to true
			set argIndex to argIndex + 1
		else if argText is "--window-placement" then
			if argIndex + 1 is greater than (count of argv) then error "--window-placement requires one of: current-screen, saved-bounds, main-display."
			set windowPlacement to my validWindowPlacement(item (argIndex + 1) of argv)
			set windowPlacementWasExplicit to true
			set argIndex to argIndex + 2
		else if my startsWithText(argText, "--window-placement=") then
			if argText is "--window-placement=" then error "--window-placement requires one of: current-screen, saved-bounds, main-display."
			set windowPlacement to my validWindowPlacement(text 20 thru -1 of argText)
			set windowPlacementWasExplicit to true
			set argIndex to argIndex + 1
		else if argText is "--active-only" then
			set activeOnly to true
			set argIndex to argIndex + 1
		else if argText is "--delay" then
			if argIndex + 1 is greater than (count of argv) then error "--delay requires a number of seconds."
			set delaySeconds to my nonNegativeIntegerFromText(item (argIndex + 1) of argv)
			set argIndex to argIndex + 2
		else if argText is "--summary" then
			set summaryMode to true
			set argIndex to argIndex + 1
		else if my startsWithText(argText, "--") then
			error "Unknown option: " & argText
		else
			set inputPath to argText
			set argIndex to argIndex + 1
		end if
	end repeat
	
	if inputPath is missing value then error "Missing session JSON path."
	if ignoreBoundsAlias and windowPlacementWasExplicit then error "--ignore-bounds cannot be combined with --window-placement."
	if ignoreBoundsAlias then set windowPlacement to "current-screen"
	
	set rootDict to my loadSession(inputPath)
	set stats to my validateSession(rootDict)
	
	if summaryMode then return my tabSummary(rootDict, stats)
	if dryRun then
		set optionText to linefeed & "- Dedupe existing URLs: " & my boolText(dedupeURLs) & linefeed & "- Window placement: " & windowPlacement & linefeed & "- Active tabs only: " & my boolText(activeOnly) & linefeed & "- Delay between restored tabs: " & delaySeconds & " second(s)"
		return (my summaryText(inputPath, rootDict, stats)) & linefeed & "Options:" & optionText & my backgroundSkipText(rootDict, activeOnly)
	end if
	
	return my restoreSession(inputPath, rootDict, windowPlacement, dedupeURLs, activeOnly, delaySeconds)
end run
