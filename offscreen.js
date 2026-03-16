chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'convert-image') {
    handleConversion(message.url, message.format)
      .then(dataUrl => sendResponse({ success: true, dataUrl }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function handleConversion(url, format) {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();

  let objectUrl;
  try {
    if (url.startsWith('data:')) {
      objectUrl = url;
    } else {
      // Fetch the image as a blob to bypass CORS (requires host_permissions in manifest)
      const response = await fetch(url);
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
    }

    return await new Promise((resolve, reject) => {
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 1.0);
        
        // Clean up object URL
        if (objectUrl.startsWith('blob:')) {
          URL.revokeObjectURL(objectUrl);
        }
        
        resolve(dataUrl);
      };

      img.onerror = () => {
        if (objectUrl.startsWith('blob:')) {
          URL.revokeObjectURL(objectUrl);
        }
        reject(new Error('Failed to load image. This could be due to CORS or an invalid image URL.'));
      };

      img.src = objectUrl;
    });
  } catch (error) {
    throw new Error('Fetch failed: ' + error.message);
  }
}
