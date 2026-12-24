package backend.controller;

import backend.service.InternshipService;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class InternshipControllerTest {
    private final InternshipService service = mock(InternshipService.class);
    private final MockMvc api = MockMvcBuilders.standaloneSetup(new InternshipController(service)).build();

    @ParameterizedTest
    @ValueSource(strings = {"/all?page=-1", "/all?size=0", "/?size=-1", "?page=-1"})
    void rejectsInvalidPagination(String query) throws Exception {
        api.perform(get("/api/internship" + query)).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/internship", "/api/internship/"})
    void acceptsBothSearchPaths(String path) throws Exception {
        api.perform(get(path).param("page", "1").param("size", "10"))
                .andExpect(status().isOk());
        verify(service).searchInternships(null, null, null, null, 1, 10);
    }
}
