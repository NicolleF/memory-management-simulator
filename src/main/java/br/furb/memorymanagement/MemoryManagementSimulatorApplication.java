package br.furb.memorymanagement;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "br.furb")
public class MemoryManagementSimulatorApplication {

    public static void main(String[] args) {
        SpringApplication.run(MemoryManagementSimulatorApplication.class, args);
    }
}
