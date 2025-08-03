import forge from 'node-forge';
import { PDFDocument, rgb } from 'pdf-lib';
import crypto from 'crypto';

class PDFSigner {
  constructor() {
    this.privateKey = null;
    this.certificate = null;
    this.initializeKeys();
  }

  initializeKeys() {
    // Generate RSA key pair for demonstration
    const keypair = forge.pki.rsa.generateKeyPair(2048);
    this.privateKey = keypair.privateKey;
    
    // Create a self-signed certificate
    const cert = forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    
    const attrs = [{
      name: 'commonName',
      value: 'Feedback System'
    }, {
      name: 'organizationName',
      value: 'University Feedback System'
    }];
    
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(this.privateKey);
    this.certificate = cert;
  }

  async signPDF(pdfBytes, metadata) {
    try {
      const pdfDoc = await PDFDocument.load(pdfBytes);
      
      // Add watermark and metadata
      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      
      // Add digital signature metadata
      const signatureData = {
        timestamp: new Date().toISOString(),
        signer: 'Feedback System',
        metadata: metadata,
        hash: crypto.createHash('sha256').update(pdfBytes).digest('hex')
      };

      // Add watermark
      firstPage.drawText('CONFIDENTIAL - UNIVERSITY FEEDBACK', {
        x: 50,
        y: firstPage.getHeight() - 30,
        size: 12,
        color: rgb(0.5, 0.5, 0.5),
      });

      // Add signature page
      const signaturePage = pdfDoc.addPage();
      signaturePage.drawText('Digital Signature Information', {
        x: 50,
        y: signaturePage.getHeight() - 100,
        size: 16,
        color: rgb(0, 0, 0),
      });

      signaturePage.drawText(`Signed by: ${signatureData.signer}`, {
        x: 50,
        y: signaturePage.getHeight() - 150,
        size: 12,
        color: rgb(0, 0, 0),
      });

      signaturePage.drawText(`Timestamp: ${signatureData.timestamp}`, {
        x: 50,
        y: signaturePage.getHeight() - 170,
        size: 12,
        color: rgb(0, 0, 0),
      });

      signaturePage.drawText(`Document Hash: ${signatureData.hash}`, {
        x: 50,
        y: signaturePage.getHeight() - 190,
        size: 10,
        color: rgb(0, 0, 0),
      });

      const signedPdfBytes = await pdfDoc.save();
      
      // Create digital signature
      const signature = this.createSignature(signatureData);
      
      return {
        signedPdf: signedPdfBytes,
        signature: signature,
        hash: signatureData.hash
      };
    } catch (error) {
      throw new Error(`PDF signing failed: ${error.message}`);
    }
  }

  createSignature(data) {
    const dataToSign = JSON.stringify(data);
    const signature = forge.pki.rsa.encrypt(dataToSign, this.privateKey, 'RSAES-PKCS1-V1_5');
    return forge.util.encode64(signature);
  }

  verifySignature(signature, originalData) {
    try {
      const decodedSignature = forge.util.decode64(signature);
      const decrypted = forge.pki.rsa.decrypt(decodedSignature, this.certificate.publicKey, 'RSAES-PKCS1-V1_5');
      const originalDataString = JSON.stringify(originalData);
      return decrypted === originalDataString;
    } catch (error) {
      return false;
    }
  }

  verifyPDFIntegrity(pdfBytes, originalHash) {
    const currentHash = crypto.createHash('sha256').update(pdfBytes).digest('hex');
    return currentHash === originalHash;
  }
}

export default new PDFSigner();