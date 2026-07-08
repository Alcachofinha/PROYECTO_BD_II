import crypto from "crypto";
import { env } from "../config/env";

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function base32Encode(buffer: Buffer): string {
    let bits = 0;
    let value = 0;
    let output = "";

    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;

        while (bits >= 5) {
            output += CROCKFORD_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        output += CROCKFORD_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
}

function normalizeToken(raw: string): string {
    return raw.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
}

function rawToken(voterRollId: number, documentNumber: string, voterCode: string): string {
    const digest = crypto
        .createHmac("sha256", env.voterTokenSecret)
        .update(`${voterRollId}:${documentNumber.trim().toUpperCase()}:${voterCode}`)
        .digest();

    return base32Encode(digest.subarray(0, 5));
}

export function computeVoterAccessToken(voterRollId: number, documentNumber: string, voterCode: string): string {
    const token = rawToken(voterRollId, documentNumber, voterCode);
    return `${token.slice(0, 4)}-${token.slice(4, 8)}`;
}

export function isValidVoterAccessToken(
    voterRollId: number,
    documentNumber: string,
    voterCode: string,
    provided: string | undefined | null
): boolean {
    if (!provided) {
        return false;
    }

    const expected = normalizeToken(rawToken(voterRollId, documentNumber, voterCode));
    const candidate = normalizeToken(provided);

    const expectedBuffer = Buffer.from(expected, "utf-8");
    const candidateBuffer = Buffer.from(candidate, "utf-8");

    if (expectedBuffer.length !== candidateBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, candidateBuffer);
}
