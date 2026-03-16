const OFFSCREEN_DOCUMENT_PATH = 'offscreen.html';

// Create context menu items on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'save-as-png',
    title: 'Save as PNG',
    contexts: ['image']
  });
  chrome.contextMenus.create({
    id: 'save-as-jpg',
    title: 'Save as JPG',
    contexts: ['image']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const format = info.menuItemId === 'save-as-png' ? 'png' : 'jpg';
  const imageUrl = info.srcUrl;

  if (!imageUrl) return;

  try {
    const dataUrl = await convertImage(imageUrl, format);
    
    // Download the resulting image
    const timestamp = new Date().getTime();
    const filename = `image_${timestamp}.${format}`;
    
    chrome.downloads.download({
      url: dataUrl,
      filename: filename,
      saveAs: true
    });
  } catch (error) {
    console.error('Conversion failed:', error);
  }
});

async function convertImage(url, format) {
  // Check if offscreen document already exists
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH)]
  });

  if (existingContexts.length === 0) {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_DOCUMENT_PATH,
      reasons: ['BLOBS'],
      justification: 'To convert images using Canvas API and Blobs'
    });
  }

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({
      type: 'convert-image',
      url: url,
      format: format
    }, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else if (response && response.success) {
        resolve(response.dataUrl);
      } else {
        reject(new Error(response?.error || 'Unknown error during conversion'));
      }
    });
  });
}
