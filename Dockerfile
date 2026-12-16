# Stage 1: Build the Spring Boot JAR with JDK 23
FROM eclipse-temurin:23-jdk AS build
WORKDIR /app

# Copy Maven wrapper and pom.xml first for dependency caching
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Copy backend source and build the executable JAR
COPY src src
RUN ./mvnw clean package -DskipTests

# Stage 2: Run the JAR on lightweight JRE 23
FROM eclipse-temurin:23-jre
WORKDIR /app
COPY --from=build /app/target/WORKPULSE-0.0.1-SNAPSHOT.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar", "--spring.profiles.active=prod"]