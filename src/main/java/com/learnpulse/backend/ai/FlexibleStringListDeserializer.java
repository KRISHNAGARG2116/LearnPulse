package com.learnpulse.backend.ai;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * Robust deserializer for List<String> fields in AI-generated DTOs.
 * Seamlessly handles:
 * - Simple JSON strings: ["Step 1", "Step 2"]
 * - Nested JSON objects emitted by smaller LLMs: [{"name": "main", "description": "Entry point"}] -> ["name: main | description: Entry point"]
 * - Single values not wrapped in arrays
 */
public class FlexibleStringListDeserializer extends JsonDeserializer<List<String>> {

    @Override
    public List<String> deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        JsonNode node = p.getCodec().readTree(p);
        List<String> result = new ArrayList<>();
        if (node == null || node.isNull()) {
            return result;
        }
        if (node.isArray()) {
            for (JsonNode item : node) {
                result.add(nodeToString(item));
            }
        } else {
            result.add(nodeToString(node));
        }
        return result;
    }

    private String nodeToString(JsonNode item) {
        if (item == null || item.isNull()) {
            return "";
        }
        if (item.isValueNode()) {
            return item.asText();
        }
        if (item.isObject()) {
            List<String> parts = new ArrayList<>();
            item.fields().forEachRemaining(entry -> {
                String val = entry.getValue().isValueNode() ? entry.getValue().asText() : entry.getValue().toString();
                parts.add(entry.getKey() + ": " + val);
            });
            return String.join(" | ", parts);
        }
        return item.toString();
    }
}
