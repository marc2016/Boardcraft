package app.boardcraft.accounts;

import java.util.Properties;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

import app.boardcraft.config.BoardcraftSettings;
import app.boardcraft.config.BoardcraftSettings.Smtp;
import app.boardcraft.config.BoardcraftSettings.SmtpSecurity;

/**
 * Sends the messages of Boardcraft, if email delivery is configured. Messages are
 * sent in the background: a request is answered equally fast whether or not it
 * caused a message, and a mail server that is down does not fail the request.
 */
@Component
public class Mailer {

    private static final Logger log = LoggerFactory.getLogger(Mailer.class);

    private static final String TIMEOUT_MILLIS = "10000";

    private final JavaMailSenderImpl sender;

    private final String from;

    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    Mailer(BoardcraftSettings settings) {
        Smtp smtp = settings.smtp().orElse(null);
        this.sender = smtp != null ? sender(smtp) : null;
        this.from = smtp != null ? smtp.from() : null;
    }

    /** Whether email delivery is configured. */
    public boolean enabled() {
        return this.sender != null;
    }

    public void send(String to, String subject, String text) {
        if (!enabled()) {
            throw new IllegalStateException("Email delivery is not configured");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(this.from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        this.executor.execute(() -> {
            try {
                this.sender.send(message);
            }
            catch (RuntimeException ex) {
                // The recipient and the text, which may hold a link, stay out of the log.
                log.error("A message with the subject \"{}\" could not be sent: {}", subject, ex.getMessage());
            }
        });
    }

    @PreDestroy
    void close() {
        this.executor.close();
    }

    private static JavaMailSenderImpl sender(Smtp smtp) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(smtp.host());
        sender.setPort(smtp.port());
        sender.setDefaultEncoding("UTF-8");
        smtp.username().ifPresent(sender::setUsername);
        smtp.password().ifPresent(sender::setPassword);
        Properties properties = sender.getJavaMailProperties();
        String prefix = "mail.smtp.";
        if (smtp.security() == SmtpSecurity.TLS) {
            sender.setProtocol("smtps");
            prefix = "mail.smtps.";
        }
        if (smtp.security() == SmtpSecurity.STARTTLS) {
            properties.setProperty("mail.smtp.starttls.enable", "true");
            properties.setProperty("mail.smtp.starttls.required", "true");
        }
        properties.setProperty(prefix + "auth", Boolean.toString(smtp.username().isPresent()));
        properties.setProperty(prefix + "connectiontimeout", TIMEOUT_MILLIS);
        properties.setProperty(prefix + "timeout", TIMEOUT_MILLIS);
        properties.setProperty(prefix + "writetimeout", TIMEOUT_MILLIS);
        return sender;
    }
}
