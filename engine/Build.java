import java.io.*;
import java.nio.file.*;
import java.util.jar.*;
import javax.tools.*;

public class Build {
    public static void main(String[] args) throws Exception {
        Path dir = Paths.get("engine");
        Path classes = dir.resolve("classes");
        Files.createDirectories(classes);
        JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
        int code = javac.run(null, null, null, "-encoding", "UTF-8", "-d", classes.toString(), dir.resolve("Engine.java").toString());
        if (code != 0) System.exit(code);
        Manifest m = new Manifest();
        m.getMainAttributes().put(Attributes.Name.MANIFEST_VERSION, "1.0");
        m.getMainAttributes().put(Attributes.Name.MAIN_CLASS, "Engine");
        try (JarOutputStream jar = new JarOutputStream(new FileOutputStream(dir.resolve("sq-db.jar").toFile()), m);
             var files = Files.walk(classes)) {
            for (Path f : (Iterable<Path>) files.filter(Files::isRegularFile).sorted()::iterator) {
                JarEntry e = new JarEntry(classes.relativize(f).toString().replace('\\', '/'));
                e.setTime(0); // the same source gives the same jar
                jar.putNextEntry(e);
                jar.write(Files.readAllBytes(f));
                jar.closeEntry();
            }
        }
        System.out.println("engine/sq-db.jar");
    }
}
