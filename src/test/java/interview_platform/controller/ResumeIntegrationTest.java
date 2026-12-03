package interview_platform.controller;

import interview_platform.entity.Resume;
import interview_platform.entity.ResumeAnalysis;
import interview_platform.entity.User;
import interview_platform.repository.ResumeAnalysisRepository;
import interview_platform.repository.ResumeRepository;
import interview_platform.repository.UserRepository;
import interview_platform.service.JwtService;
import interview_platform.service.ResumeService;
import jakarta.servlet.Filter;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class ResumeIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private ResumeAnalysisRepository analysisRepository;

    @Autowired
    private ResumeService resumeService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    private User studentOne;
    private User studentTwo;
    private String tokenOne;
    private String tokenTwo;

    private final List<Integer> createdResumeIds = new ArrayList<>();
    private final List<Integer> createdUserIds = new ArrayList<>();
    private final List<Path> createdFiles = new ArrayList<>();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .addFilters(springSecurityFilterChain)
                .build();

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        studentOne = createStudent("Resume Student One", "resume_s1_" + suffix + "@test.local");
        studentTwo = createStudent("Resume Student Two", "resume_s2_" + suffix + "@test.local");

        tokenOne = jwtService.generateToken(studentOne.getEmail());
        tokenTwo = jwtService.generateToken(studentTwo.getEmail());
    }

    @AfterEach
    void tearDown() throws IOException {
        for (Integer resumeId : createdResumeIds) {
            List<ResumeAnalysis> analyses = analysisRepository
                    .findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId);
            analysisRepository.deleteAll(analyses);

            resumeRepository.findById(resumeId).ifPresent(resume -> {
                resumeService.resolveReadablePdfPath(resume).ifPresent(path -> {
                    try {
                        Files.deleteIfExists(path);
                    } catch (IOException ignored) {
                        // Ignore cleanup error
                    }
                });
                resumeRepository.deleteById(resumeId);
            });
        }
        createdResumeIds.clear();

        for (Path path : createdFiles) {
            Files.deleteIfExists(path);
        }
        createdFiles.clear();

        for (Integer userId : createdUserIds) {
            userRepository.deleteById(userId);
        }
        createdUserIds.clear();
    }

    @Test
    void uploadGenuinePdfPersistsShortRelativeFilePathAndAllowsTextExtraction() throws Exception {
        byte[] pdfBytes = createPdfBytes(
                "Professional Summary",
                "Technical Skills: Java, Spring Boot, SQL, REST API, Git",
                "Education: B.Tech Computer Science",
                "Projects: Interview Prep Platform");

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "candidate_resume.pdf",
                "application/pdf",
                pdfBytes);

        MvcResult result = mockMvc.perform(multipart("/api/resumes/upload")
                        .file(file)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.resumeId").isNumber())
                .andExpect(jsonPath("$.fileName").value("candidate_resume.pdf"))
                .andExpect(jsonPath("$.uploadedAt").isNotEmpty())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        int resumeId = body.get("resumeId").asInt();
        createdResumeIds.add(resumeId);

        Resume stored = resumeRepository.findById(resumeId).orElseThrow();
        assertNotNull(stored.getFilePath());
        assertFalse(Path.of(stored.getFilePath()).isAbsolute());
        assertTrue(stored.getFilePath().length() <= 45);
        assertTrue(stored.getFilePath().endsWith(".pdf"));

        Path resolved = resumeService.resolveReadablePdfPath(stored).orElseThrow();
        assertTrue(resolved.startsWith(resumeService.getUploadDirectory()));
        assertTrue(Files.exists(resolved));

        mockMvc.perform(get("/api/resumes/" + resumeId + "/text")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumeId").value(resumeId))
                .andExpect(jsonPath("$.extractedText", containsString("Spring Boot")));
    }

    @Test
    void uploadRejectsEmptyDocDocxSpoofedMalformedOversizedAndTraversalPayloads() throws Exception {
        // 1. Unauthenticated
        MockMultipartFile validFile = new MockMultipartFile(
                "file",
                "resume.pdf",
                "application/pdf",
                createPdfBytes("Java SQL Git"));

        mockMvc.perform(multipart("/api/resumes/upload").file(validFile))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 2. Empty file
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "empty.pdf", "application/pdf", new byte[0]);
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(emptyFile)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 3. DOC rejection
        MockMultipartFile docFile = new MockMultipartFile(
                "file", "resume.doc", "application/msword", "dummy".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(docFile)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only PDF files are supported."));

        // 4. DOCX rejection
        MockMultipartFile docxFile = new MockMultipartFile(
                "file",
                "resume.docx",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "PK\u0003\u0004dummy".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(docxFile)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only PDF files are supported."));

        // 5. Spoofed PDF rejection (no %PDF- signature)
        MockMultipartFile spoofedPdf = new MockMultipartFile(
                "file",
                "spoofed.pdf",
                "application/pdf",
                "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(spoofedPdf)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Uploaded file is not a valid PDF document."));

        // 6. Malformed PDF rejection (has %PDF- prefix but corrupt PDF structure)
        MockMultipartFile malformedPdf = new MockMultipartFile(
                "file",
                "malformed.pdf",
                "application/pdf",
                "%PDF-1.7\nnot-valid-pdf-objects".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(malformedPdf)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Uploaded file could not be read as a valid PDF."));

        // 7. Oversized (> 10 MB)
        byte[] oversizedBytes = new byte[(10 * 1024 * 1024) + 128];
        System.arraycopy("%PDF-1.7\n".getBytes(StandardCharsets.ISO_8859_1), 0, oversizedBytes, 0, 9);
        MockMultipartFile oversizedFile = new MockMultipartFile(
                "file", "large.pdf", "application/pdf", oversizedBytes);
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(oversizedFile)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.message").value("File size must not exceed 10 MB."));

        // 8. Traversal attempt
        MockMultipartFile traversalFile = new MockMultipartFile(
                "file",
                "../../outside.pdf",
                "application/pdf",
                createPdfBytes("Java SQL Git"));
        mockMvc.perform(multipart("/api/resumes/upload")
                        .file(traversalFile)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid file name."));

        assertTrue(resumeRepository.findByUserUserIdOrderByUploadedAtDescResumeIdDesc(studentOne.getUserId()).isEmpty());
    }

    @Test
    void uploadHandlesLongFilenamesSafelyWithoutPathTruncation() throws Exception {
        String longName = "Very_Long_Resume_Filename_".repeat(12) + ".pdf";
        assertTrue(longName.length() > 260);

        MockMultipartFile file = new MockMultipartFile(
                "file",
                longName,
                "application/pdf",
                createPdfBytes("Java OOP SQL Git REST API"));

        MvcResult result = mockMvc.perform(multipart("/api/resumes/upload")
                        .file(file)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileName", endsWith(".pdf")))
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        int resumeId = body.get("resumeId").asInt();
        createdResumeIds.add(resumeId);

        Resume stored = resumeRepository.findById(resumeId).orElseThrow();
        assertTrue(stored.getFileName().length() <= 180);
        assertTrue(stored.getFileName().endsWith(".pdf"));
        assertTrue(stored.getFilePath().length() <= 45);
    }

    @Test
    void analyzeSupportsJsonRoleAndLongJobDescriptionPreservesHistoryAndValidatesErrors() throws Exception {
        int resumeId = uploadSamplePdf(
                tokenOne,
                "first_resume.pdf",
                "Professional Summary",
                "Technical Skills: Java, OOP, Spring Boot, SQL, REST API, Git, Docker",
                "Education: B.E. IT",
                "Projects: Placement Prep Portal",
                "Experience: Software Intern");

        // 1. JSON body role-based analysis
        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "Java Developer"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.analysisId").isNumber())
                .andExpect(jsonPath("$.resumeId").value(resumeId))
                .andExpect(jsonPath("$.selectedRole").value("Java Developer"))
                .andExpect(jsonPath("$.atsScore").isNumber())
                .andExpect(jsonPath("$.skillsFound", containsString("Java")))
                .andExpect(jsonPath("$.missingSkills", containsString("Data Structures")))
                .andExpect(jsonPath("$.scoringNote").isNotEmpty());

        // 2. JSON body long custom job description (> 9,000 chars, exceeding default header limit if query param)
        String longJobDescription = "We need an engineer skilled in Java, Spring Boot, Docker, SQL, and REST API. "
                + "Additional context: ".repeat(500);
        assertTrue(longJobDescription.length() > 9000);

        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "role", "Java Developer",
                                "jobDescription", longJobDescription))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.analysisTarget").value("Java Developer (custom job description)"))
                .andExpect(jsonPath("$.skillsFound", containsString("Docker")));

        // 3. Backward-compatible query parameter caller still works
        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .param("role", "Software Developer")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedRole").value("Software Developer"));

        // 4. Re-analysis history preserves all 3 records ordered newest first
        mockMvc.perform(get("/api/resume-analysis/" + resumeId + "/history")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));

        mockMvc.perform(get("/api/resume-analysis/" + resumeId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedRole").value("Software Developer"));

        // 5. Missing both role and job description returns 400 without creating extra history
        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Select a job role or provide a job description."));

        // 6. Oversized job description (> 20,000 chars) returns 400
        String oversizedJd = "Java SQL ".repeat(2500);
        assertTrue(oversizedJd.length() > 20000);
        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("jobDescription", oversizedJd))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Job description must not exceed 20,000 characters."));

        // Confirm history count unchanged at 3
        mockMvc.perform(get("/api/resume-analysis/" + resumeId + "/history")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].selectedRole").value("Software Developer"));
    }

    @Test
    void missingPhysicalPdfReturns404AndOrderingPlusCrossUserIsolationAreEnforced() throws Exception {
        int olderId = uploadSamplePdf(tokenOne, "older.pdf", "Java SQL Git");
        int newerId = uploadSamplePdf(tokenOne, "newer.pdf", "Python Flask SQL");
        int studentTwoResumeId = uploadSamplePdf(tokenTwo, "s2.pdf", "React HTML CSS");

        // 1. Listing ordered newest first and strictly scoped per user
        mockMvc.perform(get("/api/resumes")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].resumeId").value(newerId))
                .andExpect(jsonPath("$[0].fileName").value("newer.pdf"))
                .andExpect(jsonPath("$[1].resumeId").value(olderId))
                .andExpect(jsonPath("$[1].fileName").value("older.pdf"));

        mockMvc.perform(get("/api/resumes")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].resumeId").value(studentTwoResumeId));

        // 2. Cross-user isolation returns 404 with consistent message key
        mockMvc.perform(post("/api/resume-analysis/" + olderId + "/analyze")
                        .header("Authorization", "Bearer " + tokenTwo)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "Java Developer"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        mockMvc.perform(get("/api/resume-analysis/" + olderId)
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        mockMvc.perform(get("/api/resume-analysis/" + olderId + "/history")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        mockMvc.perform(get("/api/resumes/" + olderId + "/text")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 3. Delete physical file for olderId and confirm 404 (not 500) on analyze & text extraction
        Resume older = resumeRepository.findById(olderId).orElseThrow();
        Path olderFile = resumeService.resolveReadablePdfPath(older).orElseThrow();
        Files.deleteIfExists(olderFile);

        mockMvc.perform(post("/api/resume-analysis/" + olderId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "Java Developer"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", containsString("missing")));

        mockMvc.perform(get("/api/resumes/" + olderId + "/text")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", containsString("missing")));

        assertTrue(analysisRepository.findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(olderId).isEmpty());
    }

    @Test
    void downloadEnforcesOwnershipHeadersAndMissingFileHandling() throws Exception {
        byte[] uploadedBytes = createPdfBytes("Java Spring Boot SQL REST API Git");
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "my_target_resume.pdf",
                "application/pdf",
                uploadedBytes);

        MvcResult uploadResult = mockMvc.perform(multipart("/api/resumes/upload")
                        .file(file)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isCreated())
                .andReturn();

        int resumeId = objectMapper.readTree(uploadResult.getResponse().getContentAsString())
                .get("resumeId")
                .asInt();
        createdResumeIds.add(resumeId);

        // 1. Unauthenticated returns 401
        mockMvc.perform(get("/api/resumes/" + resumeId + "/download"))
                .andExpect(status().isUnauthorized());

        // 2. Cross-user returns 404
        mockMvc.perform(get("/api/resumes/" + resumeId + "/download")
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 3. Owner download returns exact PDF bytes and safe headers
        MvcResult downloadResult = mockMvc.perform(get("/api/resumes/" + resumeId + "/download")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", MediaType.APPLICATION_PDF_VALUE))
                .andExpect(header().string("Content-Disposition", allOf(
                        containsString("attachment"),
                        containsString("my_target_resume.pdf"))))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();

        assertArrayEquals(uploadedBytes, downloadResult.getResponse().getContentAsByteArray());

        // 4. Missing physical PDF returns 404
        Resume stored = resumeRepository.findById(resumeId).orElseThrow();
        Path physical = resumeService.resolveReadablePdfPath(stored).orElseThrow();
        Files.deleteIfExists(physical);

        mockMvc.perform(get("/api/resumes/" + resumeId + "/download")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", containsString("missing")));
    }

    @Test
    void deleteRemovesResumeAnalysesAndPhysicalFileAndHandlesRepeatedCrossUserAndMissingFileCases() throws Exception {
        int resumeId = uploadSamplePdf(
                tokenOne,
                "delete_target.pdf",
                "Technical Skills: Java, Spring Boot, SQL, REST API, Git");

        // Create 2 analysis history entries so cascade/FK cleanup is exercised
        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "Java Developer"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/resume-analysis/" + resumeId + "/analyze")
                        .header("Authorization", "Bearer " + tokenOne)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "Software Developer"))))
                .andExpect(status().isOk());

        Resume stored = resumeRepository.findById(resumeId).orElseThrow();
        Path physicalPath = resumeService.resolveReadablePdfPath(stored).orElseThrow();
        assertTrue(Files.exists(physicalPath));
        assertEquals(2, analysisRepository.findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId).size());

        // 1. Unauthenticated delete returns 401
        mockMvc.perform(delete("/api/resumes/" + resumeId))
                .andExpect(status().isUnauthorized());

        // 2. Cross-user delete returns 404 and preserves records + physical file
        mockMvc.perform(delete("/api/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + tokenTwo))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        assertTrue(resumeRepository.findById(resumeId).isPresent());
        assertEquals(2, analysisRepository.findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId).size());
        assertTrue(Files.exists(physicalPath));

        // 3. Owner delete removes resume, all analysis rows, and physical file
        mockMvc.perform(delete("/api/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Resume deleted successfully."))
                .andExpect(jsonPath("$.resumeId").value(resumeId));

        assertTrue(resumeRepository.findById(resumeId).isEmpty());
        assertTrue(analysisRepository.findAllByResume_ResumeIdOrderByAnalyzedAtDescAnalysisIdDesc(resumeId).isEmpty());
        assertFalse(Files.exists(physicalPath));

        // 4. Repeated delete returns 404
        mockMvc.perform(delete("/api/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 5. Missing physical file still allows deleting DB resume + analysis cleanly
        int missingFileResumeId = uploadSamplePdf(
                tokenOne,
                "missing_file_delete.pdf",
                "Python SQL Flask");
        Resume missingFileResume = resumeRepository.findById(missingFileResumeId).orElseThrow();
        Path deletedBeforeRequest = resumeService.resolveReadablePdfPath(missingFileResume).orElseThrow();
        Files.deleteIfExists(deletedBeforeRequest);

        mockMvc.perform(delete("/api/resumes/" + missingFileResumeId)
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Resume deleted successfully."));

        assertTrue(resumeRepository.findById(missingFileResumeId).isEmpty());

        // 6. Traversal/escaping path in DB cannot download or delete an external file
        Path externalFile = Files.createTempFile("resume-outside-guard-", ".pdf");
        createdFiles.add(externalFile);
        Files.write(externalFile, createPdfBytes("External Secret File"));

        Resume escapingResume = new Resume();
        escapingResume.setUser(studentOne);
        escapingResume.setFileName("escape.pdf");
        escapingResume.setFilePath(externalFile.toAbsolutePath().toString());
        Resume savedEscaping = resumeRepository.save(escapingResume);
        createdResumeIds.add(savedEscaping.getResumeId());

        mockMvc.perform(get("/api/resumes/" + savedEscaping.getResumeId() + "/download")
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/resumes/" + savedEscaping.getResumeId())
                        .header("Authorization", "Bearer " + tokenOne))
                .andExpect(status().isNotFound());

        assertTrue(Files.exists(externalFile), "External file outside uploadDirectory must remain untouched");
    }

    private int uploadSamplePdf(String token, String filename, String... lines) throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                filename,
                "application/pdf",
                createPdfBytes(lines));

        MvcResult result = mockMvc.perform(multipart("/api/resumes/upload")
                        .file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andReturn();

        int resumeId = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("resumeId")
                .asInt();
        createdResumeIds.add(resumeId);
        return resumeId;
    }

    private byte[] createPdfBytes(String... lines) throws IOException {
        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                float y = 720;
                for (String line : lines) {
                    content.newLineAtOffset(50, y);
                    content.showText(line);
                    content.newLineAtOffset(-50, -y);
                    y -= 20;
                }
                content.endText();
            }
            document.save(out);
            return out.toByteArray();
        }
    }

    private User createStudent(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("TestPass123!"));
        user.setRole("student");
        User saved = userRepository.save(user);
        createdUserIds.add(saved.getUserId());
        return saved;
    }
}
