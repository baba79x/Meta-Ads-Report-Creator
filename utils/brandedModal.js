// Branded Modal Utilities
class BrandedModal {
  static async showAPIKeyError(brandSettings = {}) {
    return new Promise((resolve) => {
      // Create overlay
      const overlay = document.createElement('div');
      overlay.id = 'branded-modal-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(10, 10, 10, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        backdrop-filter: blur(4px);
      `;

      // Create modal container
      const modal = document.createElement('div');
      modal.style.cssText = `
        background: #F5F5F3;
        border-radius: 16px;
        padding: 40px;
        max-width: 500px;
        width: 90%;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        font-family: 'DM Sans', sans-serif;
        animation: slideUp 0.3s ease-out;
      `;

      // Add animation
      const style = document.createElement('style');
      style.textContent = `
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `;
      document.head.appendChild(style);

      // Header with icon
      const header = document.createElement('div');
      header.style.cssText = `
        text-align: center;
        margin-bottom: 24px;
      `;
      header.innerHTML = `
        <div style="font-size: 48px; margin-bottom: 16px;">🔑</div>
        <h2 style="
          margin: 0;
          font-size: 24px;
          font-weight: 400;
          color: #0A0A0A;
          font-family: 'Cormorant Garamond', serif;
        ">API Key Not Configured</h2>
      `;

      // Message
      const message = document.createElement('p');
      message.style.cssText = `
        margin: 0 0 24px 0;
        font-size: 14px;
        line-height: 1.6;
        color: #9A9A96;
        text-align: center;
      `;
      message.textContent = 'To generate AI-powered insights for your reports, please configure your AI provider API key in Settings.';

      // Subtext
      const subtext = document.createElement('div');
      subtext.style.cssText = `
        background: #E8E8E6;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 24px;
        font-size: 12px;
        color: #2A2A2A;
        line-height: 1.5;
      `;
      subtext.innerHTML = `
        <strong>Next Steps:</strong><br>
        1. Click "Go to Settings" below<br>
        2. Choose your AI provider (DigitalOcean, OpenAI, etc.)<br>
        3. Paste your API key<br>
        4. Click "Test Connection"<br>
        5. Try generating your report again
      `;

      // Action buttons
      const buttonContainer = document.createElement('div');
      buttonContainer.style.cssText = `
        display: flex;
        gap: 12px;
        margin-top: 24px;
      `;

      const settingsBtn = document.createElement('button');
      settingsBtn.textContent = '⚙️ Go to Settings';
      settingsBtn.style.cssText = `
        flex: 1;
        background: #0A0A0A;
        color: #FFFFFF;
        border: none;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: 'DM Sans', sans-serif;
      `;
      settingsBtn.onmouseover = () => {
        settingsBtn.style.background = '#2A2A2A';
      };
      settingsBtn.onmouseout = () => {
        settingsBtn.style.background = '#0A0A0A';
      };
      settingsBtn.onclick = () => {
        overlay.remove();
        style.remove();
        // Open settings page in new tab
        chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
        resolve(true);
      };

      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Cancel';
      closeBtn.style.cssText = `
        flex: 1;
        background: #E8E8E6;
        color: #0A0A0A;
        border: none;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: 'DM Sans', sans-serif;
      `;
      closeBtn.onmouseover = () => {
        closeBtn.style.background = '#D4D4D0';
      };
      closeBtn.onmouseout = () => {
        closeBtn.style.background = '#E8E8E6';
      };
      closeBtn.onclick = () => {
        overlay.remove();
        style.remove();
        resolve(false);
      };

      buttonContainer.appendChild(settingsBtn);
      buttonContainer.appendChild(closeBtn);

      // Assemble modal
      modal.appendChild(header);
      modal.appendChild(message);
      modal.appendChild(subtext);
      modal.appendChild(buttonContainer);

      overlay.appendChild(modal);
      document.body.appendChild(overlay);
    });
  }

  static async showGenericError(title, message) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.id = 'branded-modal-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(10, 10, 10, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        backdrop-filter: blur(4px);
      `;

      const modal = document.createElement('div');
      modal.style.cssText = `
        background: #F5F5F3;
        border-radius: 16px;
        padding: 40px;
        max-width: 500px;
        width: 90%;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        font-family: 'DM Sans', sans-serif;
      `;

      const titleEl = document.createElement('h2');
      titleEl.style.cssText = `
        margin: 0 0 12px 0;
        font-size: 20px;
        font-weight: 400;
        color: #0A0A0A;
        font-family: 'Cormorant Garamond', serif;
      `;
      titleEl.textContent = title;

      const messageEl = document.createElement('p');
      messageEl.style.cssText = `
        margin: 0 0 24px 0;
        font-size: 14px;
        line-height: 1.6;
        color: #9A9A96;
      `;
      messageEl.textContent = message;

      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Close';
      closeBtn.style.cssText = `
        width: 100%;
        background: #0A0A0A;
        color: #FFFFFF;
        border: none;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: 'DM Sans', sans-serif;
      `;
      closeBtn.onmouseover = () => {
        closeBtn.style.background = '#2A2A2A';
      };
      closeBtn.onmouseout = () => {
        closeBtn.style.background = '#0A0A0A';
      };
      closeBtn.onclick = () => {
        overlay.remove();
        resolve(false);
      };

      modal.appendChild(titleEl);
      modal.appendChild(messageEl);
      modal.appendChild(closeBtn);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
    });
  }
}
