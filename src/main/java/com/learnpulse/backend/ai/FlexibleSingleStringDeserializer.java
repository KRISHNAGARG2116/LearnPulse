package com.learnpulse.backend.ai;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;

/**
 * Custom Jackson deserializer that flexibly parses a String field from either a JSON string,
 * a JSON array of strings (joined with space), or a JSON object.
 * Resilient against small LLMs that occasionally return an array of strings for description fields.
 */
public class FlexibleSingleStringDeserializer extends JsonDeserializer<String> {

    @Override
    public String deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
        JsonToken token = p.currentToken();

        if (token == JsonToken.VALUE_STRING) {
            String text = p.getText();
            return (text != null && !text.isBlank()) ? text : "Standard execution";
        }

        if (token == JsonToken.START_ARRAY) {
            JsonNode arrayNode = p.getCodec().readTree(p);
            StringBuilder sb = new StringBuilder();
            if (arrayNode.isArray()) {
                for (JsonNode item : arrayNode) {
                    if (item.isTextual()) {
                        if (!sb.isEmpty()) sb.append(" ");
                        sb.append(item.asText());
                    } else if (item.isObject()) {
                        if (!sb.isEmpty()) sb.append(" ");
                        sb.append(item.toString());
                    }
                }
            }
            String s = sb.toString();
            return !s.isBlank() ? s : "Standard execution";
        }

        if (token == JsonToken.START_OBJECT) {
            JsonNode objectNode = p.getCodec().readTree(p);
            return objectNode.toString();
        }

        if (token == JsonToken.VALUE_NUMBER_INT || token == JsonToken.VALUE_NUMBER_FLOAT) {
            return p.getText();
        }

        if (token == JsonToken.VALUE_TRUE || token == JsonToken.VALUE_FALSE) {
            return String.valueOf(p.getBooleanValue());
        }

        return "Standard execution";
    }
}
