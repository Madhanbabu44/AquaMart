
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import Order from "../models/Order.js";

// Download customer/admin invoice as PDF
export const downloadInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate order ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    // Find order
    const order = await Order.findById(id).populate(
      "user",
      "name email phone"
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Check authorization
    const isOwner =
      order.user?._id?.toString() === req.user._id.toString();

    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to download this invoice",
      });
    }

    // Check invoice availability
    const invoice = order.invoice;

    if (!invoice || !invoice.invoiceNumber) {
      return res.status(404).json({
        success: false,
        message: "Invoice not available for this order",
      });
    }

    // Create PDF document
    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
      bufferPages: true,
    });

    // PDF response headers
    const safeInvoiceNumber = invoice.invoiceNumber.replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeInvoiceNumber}.pdf"`
    );

    doc.pipe(res);

    const pageWidth = doc.page.width;
    const left = 45;
    const right = pageWidth - 45;

    const formatCurrency = (amount) => {
      return `Rs. ${Number(amount || 0).toFixed(2)}`;
    };

    const formatDate = (date) => {
      if (!date) return "N/A";

      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    };

    const drawLine = (y) => {
      doc
        .moveTo(left, y)
        .lineTo(right, y)
        .lineWidth(0.7)
        .strokeColor("#cccccc")
        .stroke();
    };

    const ensureSpace = (height) => {
      if (doc.y + height > doc.page.height - 65) {
        doc.addPage();
      }
    };

    // ----------------------------------
    // HEADER
    // ----------------------------------

    doc
      .font("Helvetica-Bold")
      .fontSize(25)
      .fillColor("#087f5b")
      .text("AquaMart", left, 45);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#555555")
      .text("Fresh Fish & Seafood Store", left, 75);

    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor("#222222")
      .text("INVOICE", 350, 48, {
        width: 200,
        align: "right",
      });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#444444")
      .text(`Invoice No: ${invoice.invoiceNumber}`, 320, 80, {
        width: 230,
        align: "right",
      });

    doc.text(
      `Invoice Date: ${formatDate(
        invoice.generatedAt || order.createdAt
      )}`,
      320,
      95,
      {
        width: 230,
        align: "right",
      }
    );

    doc.moveDown(3);
    drawLine(125);

    // ----------------------------------
    // SELLER DETAILS
    // ----------------------------------

    let y = 145;

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#222222")
      .text("SELLER DETAILS", left, y);

    y += 22;

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(invoice.businessName || "AquaMart Seafood Store", left, y);

    y += 16;

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#555555")
      .text(invoice.businessAddress || "Chennai, Tamil Nadu, India", left, y, {
        width: 240,
      });

    y += 30;

    if (invoice.invoiceType === "GST" && invoice.gstin) {
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor("#222222")
        .text(`GSTIN: ${invoice.gstin}`, left, y);
    }

    // ----------------------------------
    // CUSTOMER DETAILS
    // ----------------------------------

    const customerX = 320;

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor("#222222")
      .text("BILL TO", customerX, 145);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(order.deliveryAddress?.fullName || order.user?.name || "Customer", customerX, 167);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#555555")
      .text(order.deliveryAddress?.phone || order.user?.phone || "", customerX, 184);

    doc.text(
      [
        order.deliveryAddress?.addressLine,
        order.deliveryAddress?.city,
        order.deliveryAddress?.state,
        order.deliveryAddress?.pincode,
      ]
        .filter(Boolean)
        .join(", ") || "Address not available",
      customerX,
      200,
      { width: 230 }
    );

    // ----------------------------------
    // ORDER DETAILS
    // ----------------------------------

    const orderInfoY = 255;

    drawLine(orderInfoY);

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor("#222222")
      .text(`Order Reference: ${order.orderReference}`, left, orderInfoY + 12);

    doc
      .font("Helvetica")
      .fontSize(9)
      .text(
        `Order Date: ${formatDate(order.createdAt)}`,
        320,
        orderInfoY + 12
      );

    // ----------------------------------
    // ITEMS TABLE
    // ----------------------------------

    let tableY = orderInfoY + 45;

    drawLine(tableY);

    tableY += 10;

    const columns = {
      name: left,
      quantity: 310,
      price: 370,
      subtotal: 465,
    };

    const drawTableHeader = () => {
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor("#222222");

      doc.text("Product", columns.name, tableY);
      doc.text("Qty", columns.quantity, tableY, {
        width: 45,
        align: "center",
      });
      doc.text("Price", columns.price, tableY, {
        width: 75,
        align: "right",
      });
      doc.text("Amount", columns.subtotal, tableY, {
        width: 85,
        align: "right",
      });

      tableY += 22;

      drawLine(tableY);

      tableY += 10;
    };

    drawTableHeader();

    // ----------------------------------
    // PRODUCT ROWS
    // ----------------------------------

    for (const item of order.items || []) {
      const productName = item.name || "Product";
      const rowHeight = Math.max(
        25,
        doc.heightOfString(productName, {
          width: 220,
          font: "Helvetica",
          fontSize: 9,
        }) + 8
      );

      if (tableY + rowHeight > doc.page.height - 100) {
        doc.addPage();
        tableY = 50;
        drawTableHeader();
      }

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#333333")
        .text(productName, columns.name, tableY, {
          width: 220,
        });

      doc.text(
        `${item.quantity} ${item.unit || ""}`,
        columns.quantity,
        tableY,
        {
          width: 45,
          align: "center",
        }
      );

      doc.text(
        formatCurrency(item.price),
        columns.price,
        tableY,
        {
          width: 75,
          align: "right",
        }
      );

      doc.text(
        formatCurrency(
          item.subtotal ?? item.price * item.quantity
        ),
        columns.subtotal,
        tableY,
        {
          width: 85,
          align: "right",
        }
      );

      tableY += rowHeight + 8;

      drawLine(tableY);

      tableY += 10;
    }

    // ----------------------------------
    // TOTALS
    // ----------------------------------

    ensureSpace(145);

    let totalY = Math.max(tableY + 15, doc.y + 10);

    const totalX = 350;
    const amountX = 465;

    const drawTotalRow = (label, amount, bold = false) => {
      doc
        .font(bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(bold ? 11 : 9)
        .fillColor("#222222")
        .text(label, totalX, totalY, {
          width: 110,
        });

      doc.text(formatCurrency(amount), amountX, totalY, {
        width: 85,
        align: "right",
      });

      totalY += bold ? 25 : 19;
    };

    drawTotalRow(
      "Taxable Amount",
      invoice.taxableAmount
    );

    if (invoice.invoiceType === "GST") {
      drawTotalRow(
        `GST (${invoice.gstPercentage || 0}%)`,
        invoice.gstAmount
      );
    } else {
      drawTotalRow("GST", 0);
    }

    drawLine(totalY);

    totalY += 12;

    drawTotalRow(
      "Grand Total",
      invoice.totalAmount ?? order.totalAmount,
      true
    );

    // ----------------------------------
    // PAYMENT DETAILS
    // ----------------------------------

    totalY += 15;

    ensureSpace(80);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#222222")
      .text("PAYMENT DETAILS", left, totalY);

    totalY += 20;

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#555555")
      .text(`Payment Method: ${order.paymentMethod || "N/A"}`, left, totalY);

    doc.text(
      `Payment Status: ${order.paymentStatus || "Pending"}`,
      left + 200,
      totalY
    );

    // ----------------------------------
    // FOOTER
    // ----------------------------------

    const footerY = doc.page.height - 55;

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#777777")
      .text(
        "Thank you for shopping with AquaMart!",
        left,
        footerY,
        {
          width: right - left,
          align: "center",
        }
      );

    doc
      .fontSize(7)
      .text(
        "This is a computer-generated invoice.",
        left,
        footerY + 13,
        {
          width: right - left,
          align: "center",
        }
      );

    // Finish PDF
    doc.end();
  } catch (error) {
    if (res.headersSent) {
      return res.destroy(error);
    }

    next(error);
  }
};
