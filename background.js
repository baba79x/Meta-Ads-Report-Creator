// Background service worker - opens dashboard in new tab on extension click
chrome.action.onClicked.addListener(async (tab) => {
  chrome.tabs.create({
    url: 'dashboard/dashboard.html'
  });
});

// Keyboard shortcut handler (Ctrl+Shift+M)
chrome.commands.onCommand.addListener((command) => {
  if (command === '_execute_action') {
    chrome.tabs.create({
      url: 'dashboard/dashboard.html'
    });
  }
});
