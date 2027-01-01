package app.catcher.register;

record Release(String version, String url) {

    boolean isNewerThan(String installed) {
        String[] next = version.split("\\.");
        String[] current = installed.split("\\.");
        for (int index = 0; index < Math.max(next.length, current.length); index += 1) {
            int difference = Integer.compare(readPart(next, index), readPart(current, index));
            if (difference != 0) return difference > 0;
        }
        return false;
    }

    private static int readPart(String[] parts, int index) {
        return index < parts.length ? Integer.parseInt(parts[index]) : 0;
    }
}
