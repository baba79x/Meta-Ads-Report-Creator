// PDF Export Utility
const PDFExport = {
  async exportToPDF(elementId, filename) {
    // Dynamically load jsPDF and html2canvas if not already loaded
    if (typeof html2canvas === 'undefined' || typeof jsPDF === 'undefined') {
      throw new Error('PDF libraries not loaded');
    }

    const element = document.getElementById(elementId);
    if (!element) throw new Error('Element not found');

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FFFFFF'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(filename);
      return true;
    } catch (err) {
      console.error('PDF export error:', err);
      throw err;
    }
  },

  async exportMultiPageReport(pages, filename) {
    if (typeof jsPDF === 'undefined' || typeof html2canvas === 'undefined') {
      throw new Error('PDF libraries not loaded');
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < pages.length; i++) {
      const element = typeof pages[i] === 'string' 
        ? document.getElementById(pages[i]) 
        : pages[i];

      if (!element) continue;

      try {
        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#FFFFFF'
        });

        const imgData = canvas.toDataURL('image/png');
        const imgWidth = pageWidth;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        if (i > 0) {
          pdf.addPage();
        }

        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, Math.min(imgHeight, pageHeight));
      } catch (err) {
        console.error(`Error exporting page ${i}:`, err);
      }
    }

    pdf.save(filename);
    return true;
  },

  showDownloadToast(message = 'Downloaded!') {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #0A0A0A;
      color: #FFFFFF;
      padding: 12px 20px;
      border-radius: 8px;
      font-family: 'DM Sans', sans-serif;
      font-size: 12px;
      z-index: 10000;
      animation: slideIn 300ms cubic-bezier(0.16, 1, 0.3, 1);
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slideOut 300ms cubic-bezier(0.16, 1, 0.3, 1)';
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }
};
