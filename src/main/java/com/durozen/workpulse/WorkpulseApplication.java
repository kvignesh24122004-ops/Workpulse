package com.durozen.workpulse;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
class WorkpulseApplication {

	public static void main(String[] args) {
		SpringApplication.run(WorkpulseApplication.class, args);
	}

}
