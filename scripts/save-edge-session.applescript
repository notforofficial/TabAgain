use framework "Foundation"
use scripting additions

property NSJSONWritingPrettyPrinted : 1

on nsInteger(n)
	return current application's NSNumber's numberWithInteger:(n as integer)
end nsInteger

on nsBoolean(b)
	return current application's NSNumber's numberWithBool:b
end nsBoolean

on isoTimestamp()
	try
		set formatter to current application's NSDateFormatter's alloc()'s init()
		formatter's setLocale:(current application's NSLocale's localeWithLocaleIdentifier:"en_US_POSIX")
		formatter's setDateFormat:"yyyy-MM-dd'T'HH:mm:ssZZZZZ"
		formatter's setTimeZone:(current application's NSTimeZone's localTimeZone())
		return (formatter's stringFromDate:(current application's NSDate's date())) as text
	on error
		set fallbackFormatter to current application's NSDateFormatter's alloc()'s init()
		fallbackFormatter's setLocale:(current application's NSLocale's localeWithLocaleIdentifier:"en_US_POSIX")
		fallbackFormatter's setDateFormat:"yyyy-MM-dd'T'HH:mm:ssZZZZZ"
		return (fallbackFormatter's stringFromDate:(current application's NSDate's date())) as text
	end try
end isoTimestamp

on normalizedTimestamp(timestampText)
	try
		if timestampText is missing value then error "Missing timestamp."
		set normalizedText to timestampText as text
		if normalizedText is "" then error "Missing timestamp."
		if normalizedText is "missing value" then error "Invalid timestamp."
		return normalizedText
	on error
		error "Missing valid timestamp. Run this script through save-edge-session.sh."
	end try
end normalizedTimestamp

on macOSVersion()
	try
		return (current application's NSProcessInfo's processInfo()'s operatingSystemVersionString()) as text
	on error
		return "unknown"
	end try
end macOSVersion

on nsArrayFromBounds(boundsList)
	set boundsArray to current application's NSMutableArray's array()
	repeat with oneValue in boundsList
		(boundsArray's addObject:(my nsInteger(oneValue as integer)))
	end repeat
	return boundsArray
end nsArrayFromBounds

on jsonStringFromObject(rootObject)
	set jsonData to current application's NSJSONSerialization's dataWithJSONObject:rootObject options:NSJSONWritingPrettyPrinted |error|:(missing value)
	if jsonData is missing value then error "Could not serialize JSON."
	set jsonString to current application's NSString's alloc()'s initWithData:jsonData encoding:(current application's NSUTF8StringEncoding)
	return jsonString as text
end jsonStringFromObject

on writeJSONObject(rootObject, outputPath)
	set jsonData to current application's NSJSONSerialization's dataWithJSONObject:rootObject options:NSJSONWritingPrettyPrinted |error|:(missing value)
	if jsonData is missing value then error "Could not serialize session JSON."
	set wroteFile to jsonData's writeToFile:outputPath atomically:true
	if (wroteFile as boolean) is false then error "Could not write session JSON to: " & outputPath
end writeJSONObject

on indexListFromCSV(csvText)
	set indexList to {}
	set oldDelimiters to AppleScript's text item delimiters
	set AppleScript's text item delimiters to ","
	set rawItems to text items of (csvText as text)
	set AppleScript's text item delimiters to oldDelimiters
	repeat with rawItem in rawItems
		set indexValue to rawItem as integer
		if indexValue is less than 1 then error "Window indices must be positive integers."
		if indexList does not contain indexValue then set end of indexList to indexValue
	end repeat
	return indexList
end indexListFromCSV

on shouldIncludeWindow(windowIndex, windowID, selectedIndices, selectedIDs)
	if selectedIDs is not missing value then return selectedIDs contains windowID
	if selectedIndices is not missing value then return selectedIndices contains windowIndex
	return true
end shouldIncludeWindow

on validateSelectedIndices(selectedIndices, windowCount)
	if selectedIndices is missing value then return
	repeat with oneIndex in selectedIndices
		if (oneIndex as integer) is greater than windowCount then
			error "Window index " & (oneIndex as text) & " does not exist. Refresh the Edge window list and try again."
		end if
	end repeat
end validateSelectedIndices

on validateSelectedIDs(selectedIDs, currentWindowIDs)
	if selectedIDs is missing value then return
	repeat with selectedID in selectedIDs
		if currentWindowIDs does not contain (selectedID as text) then
			error "Edge window ID " & (selectedID as text) & " no longer exists. Refresh the Edge window list and try again."
		end if
	end repeat
end validateSelectedIDs

on edgeWindowBounds(edgeWindow)
	try
		set edgeBounds to bounds of edgeWindow as list
		if (count of edgeBounds) is 4 then return my nsArrayFromBounds(edgeBounds)
	end try
	return missing value
end edgeWindowBounds

on windowSummaryDict(edgeWindow, windowIndex, windowID, activeIndex, activeTitle, activeURL)
	set windowDict to current application's NSMutableDictionary's dictionary()
	tell application "/Applications/Microsoft Edge.app"
		set tabCount to count of tabs of edgeWindow
	end tell
	
	(windowDict's setObject:(my nsInteger(windowIndex)) forKey:"windowIndex")
	if windowID is not "" then (windowDict's setObject:windowID forKey:"windowID")
	(windowDict's setObject:(my nsInteger(tabCount)) forKey:"tabCount")
	(windowDict's setObject:(my nsInteger(activeIndex)) forKey:"activeTabIndex")
	(windowDict's setObject:activeTitle forKey:"activeTabTitle")
	(windowDict's setObject:activeURL forKey:"activeTabURL")
	
	set boundsArray to my edgeWindowBounds(edgeWindow)
	if boundsArray is not missing value then (windowDict's setObject:boundsArray forKey:"bounds")
	
	return windowDict
end windowSummaryDict

on sessionWindowDict(edgeWindow, windowIndex, activeIndex)
	set windowDict to current application's NSMutableDictionary's dictionary()
	set tabsArray to current application's NSMutableArray's array()
	
	(windowDict's setObject:(my nsInteger(windowIndex)) forKey:"index")
	
	try
		set windowName to name of edgeWindow as text
		(windowDict's setObject:windowName forKey:"title")
	end try
	
	(windowDict's setObject:(my nsInteger(activeIndex)) forKey:"activeTabIndex")
	
	set boundsArray to my edgeWindowBounds(edgeWindow)
	if boundsArray is not missing value then (windowDict's setObject:boundsArray forKey:"bounds")
	
	tell application "/Applications/Microsoft Edge.app"
		set tabCount to count of tabs of edgeWindow
		repeat with tabIndex from 1 to tabCount
			set edgeTab to tab tabIndex of edgeWindow
			set tabDict to current application's NSMutableDictionary's dictionary()
			
			set tabTitle to ""
			set tabURL to ""
			
			try
				set tabTitle to title of edgeTab as text
			end try
			try
				set tabURL to URL of edgeTab as text
			end try
			
			(tabDict's setObject:(my nsInteger(tabIndex)) forKey:"index")
			(tabDict's setObject:tabTitle forKey:"title")
			(tabDict's setObject:tabURL forKey:"url")
			(tabDict's setObject:(my nsBoolean(tabIndex is activeIndex)) forKey:"active")
			
			(tabsArray's addObject:tabDict)
		end repeat
	end tell
	
	(windowDict's setObject:tabsArray forKey:"tabs")
	return windowDict
end sessionWindowDict

on edgeWindowListJSON()
	set rootDict to current application's NSMutableDictionary's dictionary()
	set windowsArray to current application's NSMutableArray's array()
	
	(rootDict's setObject:"Microsoft Edge" forKey:"app")
	
	tell application "/Applications/Microsoft Edge.app"
		set windowCount to count of windows
		repeat with windowIndex from 1 to windowCount
			set edgeWindow to window windowIndex
			set activeIndex to 1
			set activeTitle to ""
			set activeURL to ""
			set windowID to ""
			try
				set windowID to id of edgeWindow as text
			end try
			try
				set activeIndex to active tab index of edgeWindow
			end try
			try
				set activeEdgeTab to tab activeIndex of edgeWindow
				try
					set activeTitle to title of activeEdgeTab as text
				end try
				try
					set activeURL to URL of activeEdgeTab as text
				end try
			end try
			(windowsArray's addObject:(my windowSummaryDict(edgeWindow, windowIndex, windowID, activeIndex, activeTitle, activeURL)))
		end repeat
	end tell
	
	(rootDict's setObject:(my nsInteger((windowsArray's |count|()) as integer)) forKey:"windowCount")
	(rootDict's setObject:windowsArray forKey:"windows")
	return my jsonStringFromObject(rootDict)
end edgeWindowListJSON

on saveSessionJSON(outputPath, selectedIndices, selectedIDs, createdAt)
	set rootDict to current application's NSMutableDictionary's dictionary()
	set windowsArray to current application's NSMutableArray's array()
	set totalTabs to 0
	
	(rootDict's setObject:"edge-reading-session/v1" forKey:"format")
	(rootDict's setObject:(my nsInteger(1)) forKey:"schemaVersion")
	(rootDict's setObject:"Microsoft Edge" forKey:"app")
	(rootDict's setObject:"Microsoft Edge" forKey:"browser")
	(rootDict's setObject:createdAt forKey:"createdAt")
	(rootDict's setObject:createdAt forKey:"savedAt")
	(rootDict's setObject:(my macOSVersion()) forKey:"macOSVersion")
	
	tell application "/Applications/Microsoft Edge.app"
		set edgeVersion to "unknown"
		try
			set edgeVersion to version as text
		end try
		(rootDict's setObject:edgeVersion forKey:"edgeVersion")
		
		set edgeWindows to windows
		set edgeWindowCount to count of edgeWindows
		my validateSelectedIndices(selectedIndices, edgeWindowCount)
		set currentWindowIDs to {}
		repeat with windowIndex from 1 to edgeWindowCount
			set edgeWindow to item windowIndex of edgeWindows
			set windowID to ""
			try
				set windowID to id of edgeWindow as text
			end try
			set end of currentWindowIDs to windowID
		end repeat
		my validateSelectedIDs(selectedIDs, currentWindowIDs)
		
		repeat with windowIndex from 1 to edgeWindowCount
			set edgeWindow to item windowIndex of edgeWindows
			set windowID to item windowIndex of currentWindowIDs
			if my shouldIncludeWindow(windowIndex, windowID, selectedIndices, selectedIDs) then
				set activeIndex to 1
				try
					set activeIndex to active tab index of edgeWindow
				end try
				set tabCount to count of tabs of edgeWindow
				set totalTabs to totalTabs + tabCount
				(windowsArray's addObject:(my sessionWindowDict(edgeWindow, windowIndex, activeIndex)))
			end if
		end repeat
	end tell
	
	(rootDict's setObject:windowsArray forKey:"windows")
	(rootDict's setObject:(my nsInteger((windowsArray's |count|()) as integer)) forKey:"windowCount")
	(rootDict's setObject:(my nsInteger(totalTabs)) forKey:"tabCount")
	
	my writeJSONObject(rootDict, outputPath)
	return outputPath
end saveSessionJSON

on run argv
	if (count of argv) is less than 1 then
		error "Usage: osascript save-edge-session.applescript [--list-windows] [--timestamp ISO_TIMESTAMP] [--windows 1,3] [--window-id ID] /path/to/session.json"
	end if
	
	set firstArg to item 1 of argv
	if firstArg is "--list-windows" then
		return my edgeWindowListJSON()
	end if
	
	set selectedIndices to missing value
	set selectedIDs to missing value
	set createdAt to missing value
	set outputPath to missing value
	set argIndex to 1
	
	repeat while argIndex ≤ (count of argv)
		set argText to item argIndex of argv
		if argText is "--timestamp" then
			if argIndex + 1 is greater than (count of argv) then error "--timestamp requires a value."
			set createdAt to my normalizedTimestamp(item (argIndex + 1) of argv)
			set argIndex to argIndex + 2
		else if argText is "--windows" then
			if argIndex + 1 is greater than (count of argv) then error "--windows requires a value."
			set selectedIndices to my indexListFromCSV(item (argIndex + 1) of argv)
			set argIndex to argIndex + 2
		else if argText is "--window-id" then
			if argIndex + 1 is greater than (count of argv) then error "--window-id requires a value."
			set windowID to item (argIndex + 1) of argv as text
			if windowID is "" then error "--window-id requires a non-empty value."
			if selectedIDs is missing value then set selectedIDs to {}
			if selectedIDs does not contain windowID then set end of selectedIDs to windowID
			set argIndex to argIndex + 2
		else if argText starts with "--" then
			error "Unknown option: " & argText
		else
			set outputPath to argText
			set argIndex to argIndex + 1
		end if
	end repeat
	
	if outputPath is missing value then error "Missing output path."
	if selectedIndices is not missing value and selectedIDs is not missing value then error "--windows cannot be combined with --window-id."
	if createdAt is missing value then set createdAt to my normalizedTimestamp(my isoTimestamp())
	
	return my saveSessionJSON(outputPath, selectedIndices, selectedIDs, createdAt)
end run
