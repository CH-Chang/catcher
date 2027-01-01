package app.catcher.register;

import java.nio.FloatBuffer;

final class DigitDecoder {

    private static final int BLANK = 0;
    private static final int[] DIGIT_INDEXES = { 6749, 4410, 78, 7721, 5806, 6977, 5961, 409, 6979, 2879 };

    private DigitDecoder() {}

    static String decode(FloatBuffer scores, int classes) {
        StringBuilder digits = new StringBuilder();
        int previous = -1;
        for (int start = 0; start + classes <= scores.limit(); start += classes) {
            int best = -1;
            float bestScore = scores.get(start + BLANK);
            for (int digit = 0; digit < DIGIT_INDEXES.length; digit++) {
                float score = scores.get(start + DIGIT_INDEXES[digit]);
                if (score > bestScore) {
                    best = digit;
                    bestScore = score;
                }
            }
            if (best != -1 && best != previous) digits.append(best);
            previous = best;
        }
        return digits.toString();
    }
}
