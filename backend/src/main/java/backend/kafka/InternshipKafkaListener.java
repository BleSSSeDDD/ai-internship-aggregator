package backend.kafka;

import backend.service.InternshipService;
import com.aggregator.internship.CompanyInternship;
import com.google.protobuf.InvalidProtocolBufferException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class InternshipKafkaListener {

    private final InternshipService internshipService;


    @KafkaListener(
            topics = "internships",
            groupId = "internship-db-consumer",
            containerFactory = "kafkaBatchListenerContainerFactory"
    )
    public void listenBatch(List<byte[]> payloads) {
        List<CompanyInternship> internships = new ArrayList<>();

        for (byte[] payload : payloads) {
            if (payload == null) {
                continue;
            }

            try {
                CompanyInternship internship = CompanyInternship.parseFrom(payload);

                if (internship.getCompanyName().isBlank() || internship.getPositionName().isBlank()
                        || internship.getMinSalary() < 0) {
                    log.warn("Skipping internship with missing company, position or invalid salary");
                    continue;
                }

                internships.add(internship);

            } catch (InvalidProtocolBufferException e) {
                log.warn("Skipping invalid Protobuf message: {}", e.getMessage());
            }
        }

        if (!internships.isEmpty()) {
            internshipService.saveBatch(internships);
            log.debug("Successfully processed batch of {} internships", internships.size());
        }
    }
}