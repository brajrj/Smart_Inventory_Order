const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: Number(process.env.EMAIL_PORT) === 465,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendStockAlert = async (to, product) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.FROM_EMAIL,
      to,
      subject: `Low stock alert: ${product.name}`,
      text: `Product "${product.name}" is low in stock.\nRemaining: ${product.stock}\nThreshold: ${product.threshold}`
    });
    console.log('Stock alert sent', info.messageId);
    return info;
  } catch (err) {
    console.error('Failed to send stock alert', err);
    throw err;
  }
};

module.exports = { sendStockAlert };
