import PDFDocument from 'pdfkit';

const formatInr = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

export const renderPdf = async (
  draw: (doc: PDFKit.PDFDocument) => void,
): Promise<Buffer> => {
  const doc = new PDFDocument({ size: 'A4', margin: 48 });
  const chunks: Buffer[] = [];

  return new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    draw(doc);
    doc.end();
  });
};

export const pdfService = {
  async buildInvoicePdf(input: {
    order: any;
    company: any;
    invoiceNumber: string;
  }) {
    return renderPdf((doc) => {
      doc.fontSize(26).fillColor('#C96A12').text('CarBhejo Invoice');
      doc.moveDown();
      doc.fontSize(12).fillColor('#10233E');
      doc.text(`Invoice #: ${input.invoiceNumber}`);
      doc.text(`Order: ${input.order.publicId}`);
      doc.text(`Company: ${input.company.name}`);
      doc.text(`Issued: ${new Date().toLocaleDateString('en-IN')}`);
      doc.moveDown();
      doc.text(`Customer: ${input.order.customerSnapshot?.name || 'N/A'}`);
      doc.text(`Pickup: ${input.order.pickup?.label || ''}`);
      doc.text(`Delivery: ${input.order.delivery?.label || ''}`);
      doc.moveDown();
      doc.text(`Carrier price: ${formatInr(input.order.pricing?.carrierPrice || input.order.pricing?.totalCarrierPrice || 0)}`);
      doc.text(`Broker fee: ${formatInr(input.order.pricing?.brokerFee || 0)}`);
      doc.text(`Client total: ${formatInr(input.order.pricing?.clientPrice || input.order.pricing?.totalClientPrice || 0)}`);
      doc.moveDown();
      doc.text('Vehicles', { underline: true });
      for (const vehicle of input.order.vehicles || []) {
        doc.text(`${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.vehicleType})`);
      }
    });
  },

  async buildBolPdf(input: {
    order: any;
    company: any;
    bolNumber: string;
  }) {
    return renderPdf((doc) => {
      doc.fontSize(24).fillColor('#C96A12').text('Consignment Note / LR');
      doc.moveDown();
      doc.fontSize(12).fillColor('#10233E');
      doc.text(`LR #: ${input.bolNumber}`);
      doc.text(`Order: ${input.order.publicId}`);
      doc.text(`Transport company: ${input.company.name}`);
      doc.moveDown();
      doc.text(`Pickup contact: ${input.order.pickup?.contactName || 'N/A'}`);
      doc.text(`Delivery contact: ${input.order.delivery?.contactName || 'N/A'}`);
      doc.text(`Special instructions: ${input.order.specialInstructions || 'None'}`);
      doc.moveDown();
      doc.text('Vehicle manifest', { underline: true });
      for (const vehicle of input.order.vehicles || []) {
        doc.text(`${vehicle.year} ${vehicle.make} ${vehicle.model} | VIN: ${vehicle.vin || 'N/A'}`);
      }
    });
  },
};