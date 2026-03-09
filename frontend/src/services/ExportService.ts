import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import i18n from '../i18n';

export interface ReportData {
    projectName: string;
    clientName: string;
    metrics: {
        coverage: number;
        gap: number;
        totalBugs: number;
        criticalBugs: number;
        avgAging: string;
    };
    qiAverage: number;
    risks: string;
}

export async function exportToPDF(elementId: string, filename: string = 'dashboard-qa.pdf', data?: ReportData) {
    const element = document.getElementById(elementId);
    if (!element) {
        alert(i18n.t('export_service.error_content_not_found'));
        return;
    }

    try {
        // Ensure custom webfonts are ready before rasterization.
        if (document.fonts?.ready) {
            await document.fonts.ready;
        }

        const computedBg = getComputedStyle(document.body).backgroundColor || '#0f172a';
        const targetWidth = Math.max(element.scrollWidth, element.clientWidth);
        const targetHeight = Math.max(element.scrollHeight, element.clientHeight);
        const safeMax = 14000; // Avoid browser canvas hard limits on huge pages.
        const safeWidth = Math.min(targetWidth, safeMax);
        const safeHeight = Math.min(targetHeight, safeMax);
        const pixelRatio = window.devicePixelRatio || 1;
        const areaPixels = safeWidth * safeHeight;
        const scale = areaPixels > 20_000_000 ? 1 : Math.min(2, Math.max(1.1, pixelRatio));

        // Expand scrollable container to capture full content (print-like snapshot).
        const previousInline = {
            height: element.style.height,
            maxHeight: element.style.maxHeight,
            overflow: element.style.overflow,
            overflowY: element.style.overflowY,
            overflowX: element.style.overflowX,
        };
        const previousScrollTop = element.scrollTop;
        element.style.height = `${safeHeight}px`;
        element.style.maxHeight = 'none';
        element.style.overflow = 'visible';
        element.style.overflowY = 'visible';
        element.style.overflowX = 'visible';
        element.scrollTop = 0;

        const captureWithOptions = async (fallback: boolean) => html2canvas(element, {
            scale: fallback ? 1 : scale,
            useCORS: true,
            allowTaint: false,
            backgroundColor: fallback ? '#ffffff' : computedBg,
            imageTimeout: 20000,
            width: safeWidth,
            height: safeHeight,
            windowWidth: safeWidth,
            windowHeight: safeHeight,
            scrollX: 0,
            scrollY: 0,
            onclone: (clonedDoc) => {
                // Disable animation and heavy effects that frequently break html2canvas.
                const style = clonedDoc.createElement('style');
                style.innerHTML = `
                    * {
                        animation: none !important;
                        transition: none !important;
                        caret-color: transparent !important;
                    }
                `;
                clonedDoc.head.appendChild(style);
            },
            logging: false,
        });

        let canvas: HTMLCanvasElement;
        try {
            canvas = await captureWithOptions(false);
        } catch {
            // Retry with conservative options.
            canvas = await captureWithOptions(true);
        } finally {
            // Restore original styles/scroll.
            element.style.height = previousInline.height;
            element.style.maxHeight = previousInline.maxHeight;
            element.style.overflow = previousInline.overflow;
            element.style.overflowY = previousInline.overflowY;
            element.style.overflowX = previousInline.overflowX;
            element.scrollTop = previousScrollTop;
        }

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const isLandscape = canvas.width >= canvas.height;
        const pdf = new jsPDF({
            orientation: isLandscape ? 'landscape' : 'portrait',
            unit: 'mm',
            format: 'a4',
        });

        // Optional: Page 1 with Executive Summary
        if (data) {
            const sumPdf = new jsPDF('p', 'mm', 'a4');
            const margin = 20;
            let y = 30;

            sumPdf.setFontSize(24);
            sumPdf.setTextColor(59, 130, 246); // Blue
            sumPdf.text(i18n.t('export_service.executive_report_title'), margin, y);

            y += 15;
            sumPdf.setFontSize(14);
            sumPdf.setTextColor(100);
            sumPdf.text(i18n.t('export_service.project_client_line', { project: data.projectName, client: data.clientName }), margin, y);
            sumPdf.text(i18n.t('export_service.date_line', { date: new Date().toLocaleDateString() }), margin, y + 7);

            y += 30;
            sumPdf.setFontSize(18);
            sumPdf.setTextColor(0);
            sumPdf.text(i18n.t('export_service.statistical_summary'), margin, y);

            y += 10;
            sumPdf.setFontSize(11);
            sumPdf.text(i18n.t('export_service.current_coverage', { value: data.metrics.coverage.toFixed(1) }), margin + 5, y);
            sumPdf.text(i18n.t('export_service.production_gap', { value: data.metrics.gap.toFixed(1) }), margin + 5, y + 7);
            sumPdf.text(i18n.t('export_service.average_quality', { value: data.qiAverage.toFixed(0) }), margin + 5, y + 14);
            sumPdf.text(i18n.t('export_service.active_defects', {
                total: data.metrics.totalBugs,
                critical: data.metrics.criticalBugs,
            }), margin + 5, y + 21);
            sumPdf.text(i18n.t('export_service.average_lifetime', { value: data.metrics.avgAging }), margin + 5, y + 28);

            y += 45;
            sumPdf.setFontSize(18);
            sumPdf.text(i18n.t('export_service.risk_analysis'), margin, y);
            y += 10;
            sumPdf.setFontSize(10);
            const splitRisks = sumPdf.splitTextToSize(data.risks || i18n.t('export_service.no_critical_risk_mapped'), 170);
            sumPdf.text(splitRisks, margin + 5, y);

            // Add the dashboard screenshot as second page
            const pageWidth = sumPdf.internal.pageSize.getWidth();
            const pageHeight = sumPdf.internal.pageSize.getHeight();
            const imageHeight = (canvas.height * pageWidth) / canvas.width;
            let remaining = imageHeight;
            let offsetY = 0;

            sumPdf.addPage();
            sumPdf.addImage(imgData, 'JPEG', 0, offsetY, pageWidth, imageHeight);
            remaining -= pageHeight;

            while (remaining > 0) {
                offsetY -= pageHeight;
                sumPdf.addPage();
                sumPdf.addImage(imgData, 'JPEG', 0, offsetY, pageWidth, imageHeight);
                remaining -= pageHeight;
            }
            sumPdf.save(filename);
            return;
        }

        // Generic export: paginate long content.
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imageHeight = (canvas.height * pageWidth) / canvas.width;
        let remaining = imageHeight;
        let offsetY = 0;

        pdf.addImage(imgData, 'JPEG', 0, offsetY, pageWidth, imageHeight);
        remaining -= pageHeight;

        while (remaining > 0) {
            offsetY -= pageHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, offsetY, pageWidth, imageHeight);
            remaining -= pageHeight;
        }

        pdf.save(filename);
    } catch (error) {
        console.error('Export failed:', error);
        alert(i18n.t('export_service.error_export_pdf'));
    }
}
