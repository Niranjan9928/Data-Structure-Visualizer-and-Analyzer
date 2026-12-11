package com.dsms.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Server-side AI Data Structures Chatbot endpoint (OpenAI / ChatGPT, Gemini, Groq, OpenRouter).
 * Uses ONLY the server-configured API key (application.properties or env var) so the key is
 * never exposed to or editable by end users.
 */
@RestController
@RequestMapping("/api")
public class ChatController {
    private final ObjectMapper om;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    @Value("${dsms.ai.api-key:}")
    private String configuredKey;

    @Value("${dsms.ai.provider:auto}")
    private String configuredProvider;

    @Value("${dsms.ai.model:}")
    private String configuredModel;

    public ChatController(ObjectMapper om) {
        this.om = om;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestAttribute("userId") long userId, @RequestBody Map<String, Object> body) {
        String message = str(body.get("message"));
        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please enter a question."));
        }

        String apiKey = sanitizeApiKey(resolveServerKey());
        if (apiKey == null || apiKey.isBlank()) {
            return ResponseEntity.status(503).body(Map.of(
                "error", "Chatbot is not configured yet. Set the DSMS_AI_API_KEY environment variable on the server."
            ));
        }

        String provider = detectProvider(configuredProvider, apiKey);
        String rawModel = configuredModel == null ? "" : configuredModel.trim();
        // Only accept valid model IDs (no spaces); fall back to provider default if a human display name was entered
        String model = (!rawModel.isBlank() && !rawModel.contains(" "))
                ? rawModel
                : defaultModel(provider);

        try {
            String reply = "gemini".equals(provider)
                    ? callGemini(apiKey, model, message.trim(), body.get("context"), body.get("history"))
                    : callOpenAiCompatible(provider, apiKey, model, message.trim(), body.get("context"), body.get("history"));
            return ResponseEntity.ok(Map.of("reply", reply));
        } catch (ApiCallException e) {
            return ResponseEntity.status(e.status).body(Map.of("error", redact(e.getMessage(), apiKey)));
        } catch (Exception e) {
            e.printStackTrace();
            String detail = e.getMessage() == null ? e.getClass().getSimpleName() : e.getClass().getSimpleName() + ": " + e.getMessage();
            return ResponseEntity.status(502).body(Map.of("error", "Could not reach AI service (" + redact(detail, apiKey) + ")."));
        }
    }

    private String resolveServerKey() {
        if (configuredKey != null && !configuredKey.isBlank()) return configuredKey.trim();
        for (String env : List.of("OPENAI_API_KEY", "GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY")) {
            String v = System.getenv(env);
            if (v != null && !v.isBlank()) return v.trim();
        }
        return null;
    }

    private static String detectProvider(String hint, String key) {
        if (hint != null && !hint.isBlank() && !"auto".equalsIgnoreCase(hint.trim())) {
            return hint.trim().toLowerCase(Locale.ROOT);
        }
        if (key.startsWith("AIza") || key.startsWith("AQ.")) return "gemini";
        if (key.startsWith("gsk_")) return "groq";
        if (key.startsWith("sk-or-")) return "openrouter";
        return "openai";
    }

    private static String defaultModel(String provider) {
        return switch (provider) {
            case "gemini" -> "gemini-2.5-flash";
            case "groq" -> "llama-3.3-70b-versatile";
            case "openrouter" -> "openai/gpt-4o-mini";
            default -> "gpt-4o-mini";
        };
    }

    private static String endpointFor(String provider) {
        return switch (provider) {
            case "groq" -> "https://api.groq.com/openai/v1/chat/completions";
            case "openrouter" -> "https://openrouter.ai/api/v1/chat/completions";
            default -> "https://api.openai.com/v1/chat/completions";
        };
    }

    private static String sanitizeApiKey(String raw) {
        if (raw == null) return null;
        String s = raw.trim();
        if (s.isEmpty()) return "";
        Matcher m = Pattern
                .compile("(?:X-goog-api-key:|Bearer\\s+|key=)[\"']?([A-Za-z0-9_.\\-]+)", Pattern.CASE_INSENSITIVE)
                .matcher(s);
        if (m.find()) return m.group(1).trim();
        Matcher km = Pattern
                .compile("\\b(AIza[0-9A-Za-z_\\-]+|AQ\\.[0-9A-Za-z_.\\-]+|sk-[0-9A-Za-z_\\-]+|gsk_[0-9A-Za-z_\\-]+)\\b")
                .matcher(s);
        if (km.find()) return km.group(1).trim();
        return s.replaceAll("^[\"']+|[\"']+$", "").trim();
    }

    private static String redact(String msg, String apiKey) {
        if (msg == null) return "AI request failed.";
        return (apiKey != null && !apiKey.isEmpty()) ? msg.replace(apiKey, "***") : msg;
    }

    private String buildSystemPrompt(Object context) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are DS Tutor, a friendly, expert Data Structures and Algorithms assistant inside 'Data Structure Lab'.\n")
          .append("Your job is to help students solve ANY question related to Data Structures and Algorithms:\n")
          .append("- Explain concepts clearly with intuition, edge cases, and real-world analogies.\n")
          .append("- Provide step-by-step dry runs and traces (infix/postfix, recursion, BST, heaps, sorting, BFS/DFS/Dijkstra, DP).\n")
          .append("- State Time and Space Complexity (Big-O) clearly.\n")
          .append("- Give clean, readable code (Java by default unless the student asks for C++, Python, or JavaScript).\n")
          .append("- If the student asks about their current structure/workspace, inspect the live state provided below.\n")
          .append("- If the student asks something completely unrelated to computer science / data structures / algorithms, politely remind them you specialize in Data Structures & Algorithms.\n")
          .append("Keep formatting clean using short headings, bullet points, and fenced code blocks.\n");
        if (context != null) {
            try {
                sb.append("\nLive workspace context: ").append(om.writeValueAsString(context));
            } catch (Exception ignored) {}
        }
        return sb.toString();
    }

    private String callOpenAiCompatible(String provider, String apiKey, String model, String message, Object context, Object history) throws Exception {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", buildSystemPrompt(context)));

        if (history instanceof List<?> list) {
            int start = Math.max(0, list.size() - 12);
            for (int i = start; i < list.size(); i++) {
                if (list.get(i) instanceof Map<?, ?> m) {
                    String role = "bot".equals(String.valueOf(m.get("role"))) || "assistant".equals(String.valueOf(m.get("role")))
                            ? "assistant" : "user";
                    String text = str(m.get("text"));
                    if (text != null && !text.isBlank()) messages.add(Map.of("role", role, "content", text));
                }
            }
        }
        messages.add(Map.of("role", "user", "content", message));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("temperature", 0.4);

        HttpRequest.Builder req = HttpRequest.newBuilder()
                .uri(URI.create(endpointFor(provider)))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(om.writeValueAsString(payload)));

        if ("openrouter".equals(provider)) {
            req.header("HTTP-Referer", "http://localhost:8080");
            req.header("X-Title", "Data Structure Lab");
        }

        HttpResponse<String> res = http.send(req.build(), HttpResponse.BodyHandlers.ofString());
        JsonNode root = safeParse(res.body());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            String err = root.path("error").path("message").asText("");
            if (err.isBlank()) err = "AI service returned status " + res.statusCode();
            throw new ApiCallException(400, err);
        }
        String text = root.path("choices").path(0).path("message").path("content").asText("");
        if (text.isBlank()) throw new ApiCallException(502, "Empty response from AI model.");
        return text;
    }

    private String callGemini(String apiKey, String model, String message, Object context, Object history) throws Exception {
        List<Map<String, Object>> contents = new ArrayList<>();
        if (history instanceof List<?> list) {
            int start = Math.max(0, list.size() - 12);
            for (int i = start; i < list.size(); i++) {
                if (list.get(i) instanceof Map<?, ?> m) {
                    String role = "bot".equals(String.valueOf(m.get("role"))) || "assistant".equals(String.valueOf(m.get("role")))
                            ? "model" : "user";
                    String text = str(m.get("text"));
                    if (text != null && !text.isBlank()) {
                        contents.add(Map.of("role", role, "parts", List.of(Map.of("text", text))));
                    }
                }
            }
        }
        contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", message))));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("systemInstruction", Map.of("parts", List.of(Map.of("text", buildSystemPrompt(context)))));
        payload.put("contents", contents);
        payload.put("generationConfig", Map.of("temperature", 0.4));

        String payloadJson = om.writeValueAsString(payload);
        LinkedHashSet<String> candidates = new LinkedHashSet<>();
        candidates.add(model);
        candidates.addAll(List.of("gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-flash-latest"));

        ApiCallException lastErr = null;
        for (String candidate : candidates) {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + candidate + ":generateContent";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .header("X-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payloadJson))
                    .build();

            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            JsonNode root = safeParse(res.body());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
                if (!text.isBlank()) return text;
                lastErr = new ApiCallException(502, "Empty response from Gemini.");
                continue;
            }
            String err = root.path("error").path("message").asText("");
            if (err.isBlank()) err = "Gemini API returned status " + res.statusCode();
            lastErr = new ApiCallException(res.statusCode() == 503 || res.statusCode() == 429 ? 503 : 400, err);
            if (!isRetryableModelError(res.statusCode(), err)) {
                throw lastErr;
            }
        }
        throw lastErr != null ? lastErr : new ApiCallException(503, "All Gemini models are currently busy.");
    }

    private static boolean isRetryableModelError(int code, String err) {
        if (code == 404 || code == 429 || code == 500 || code == 502 || code == 503 || code == 504) return true;
        String low = err == null ? "" : err.toLowerCase(Locale.ROOT);
        return low.contains("high demand") || low.contains("overloaded") || low.contains("unavailable")
                || low.contains("quota") || low.contains("rate limit") || low.contains("not found");
    }

    private JsonNode safeParse(String json) {
        try { return om.readTree(json); } catch (Exception e) { return om.createObjectNode(); }
    }

    private static String str(Object o) { return o == null ? null : String.valueOf(o); }

    private static class ApiCallException extends RuntimeException {
        final int status;
        ApiCallException(int status, String message) { super(message); this.status = status; }
    }
}
