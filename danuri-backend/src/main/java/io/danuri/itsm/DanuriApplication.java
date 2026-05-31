package io.danuri.itsm;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DanuriApplication {

    public static void main(String[] args) {
        SpringApplication.run(DanuriApplication.class, args);
    }
}
