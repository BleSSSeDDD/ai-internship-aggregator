package backend.kafka;

import backend.service.InternshipService;
import com.aggregator.internship.CompanyInternship;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;

import static org.mockito.Mockito.*;

class InternshipKafkaListenerTest {
    private final InternshipService service = mock(InternshipService.class);
    private final InternshipKafkaListener listener = new InternshipKafkaListener(service);

    @Test
    void keepsValidRecordsInMixedBatch() {
        var job = CompanyInternship.newBuilder()
                .setCompanyName("Acme")
                .setPositionName("Go")
                .build();

        listener.listenBatch(Arrays.asList(
                null,
                new byte[]{-1},
                job.toBuilder().setCompanyName(" ").build().toByteArray(),
                job.toBuilder().setMinSalary(-1).build().toByteArray(),
                job.toByteArray()
        ));

        verify(service).saveBatch(List.of(job));
    }

    @Test
    void skipsBatchWithoutPositions() {
        var empty = CompanyInternship.newBuilder().setCompanyName("Acme").build();
        listener.listenBatch(List.of(empty.toByteArray()));
        verifyNoInteractions(service);
    }
}
