package interview_platform.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

@Service
public class PdfTextExtractorService {

    private static final int PDF_HEADER_SCAN_LIMIT = 1024;

    public String extractText(String filePath) throws IOException {
        Path path = Path.of(filePath);
        try (PDDocument document = Loader.loadPDF(path.toFile())) {
            PDFTextStripper textStripper = new PDFTextStripper();
            return textStripper.getText(document);
        }
    }

    public String extractText(Path path) throws IOException {
        try (PDDocument document = Loader.loadPDF(path.toFile())) {
            PDFTextStripper textStripper = new PDFTextStripper();
            return textStripper.getText(document);
        }
    }

    /**
     * Validates that raw uploaded bytes start with a PDF signature, are not encrypted,
     * and can be parsed cleanly by PDFBox. Throws IllegalArgumentException for invalid PDFs.
     */
    public void validateReadablePdf(byte[] pdfBytes) {
        if (pdfBytes == null || pdfBytes.length == 0) {
            throw new IllegalArgumentException("Please select a resume file.");
        }

        if (!hasPdfSignature(pdfBytes)) {
            throw new IllegalArgumentException(
                    "Uploaded file is not a valid PDF document.");
        }

        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            if (document.isEncrypted()) {
                throw new IllegalArgumentException(
                        "Password-protected or encrypted PDFs are not supported.");
            }
            if (document.getNumberOfPages() <= 0) {
                throw new IllegalArgumentException(
                        "Uploaded PDF contains no pages.");
            }
            PDFTextStripper textStripper = new PDFTextStripper();
            textStripper.getText(document);
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (IOException e) {
            throw new IllegalArgumentException(
                    "Uploaded file could not be read as a valid PDF.");
        }
    }

    private boolean hasPdfSignature(byte[] bytes) {
        int scanLength = Math.min(bytes.length, PDF_HEADER_SCAN_LIMIT);
        String prefix = new String(bytes, 0, scanLength, StandardCharsets.ISO_8859_1);
        return prefix.contains("%PDF-");
    }
}
