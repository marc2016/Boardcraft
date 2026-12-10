package app.boardcraft;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Reports which build of Boardcraft is running. */
@RestController
@RequestMapping("/api")
class InfoController {

    static final String DEVELOPMENT_VERSION = "0.0.0-dev";
    static final String UNKNOWN_COMMIT = "unknown";

    record Info(String name, String version, String commit) {
    }

    private final Info info;

    InfoController(ObjectProvider<BuildProperties> buildProperties) {
        BuildProperties build = buildProperties.getIfAvailable();
        String version = build != null && build.getVersion() != null ? build.getVersion() : DEVELOPMENT_VERSION;
        String commit = build != null && build.get("commit") != null ? build.get("commit") : UNKNOWN_COMMIT;
        this.info = new Info("Boardcraft", version, commit);
    }

    @GetMapping("/info")
    Info info() {
        return this.info;
    }
}
