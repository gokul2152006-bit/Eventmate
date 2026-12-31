package com.eventmate;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.nio.file.Path;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class ApiTest {
  @TempDir Path dir;
  @Test void checkoutRetryAndOwnershipSurviveRestart() throws Exception {
    Api api = create();
    var customer = new Api.Credentials("Buyer", "buyer@example.com", "password123");
    String auth = "Bearer " + api.register(customer).get("token");
    String other = "Bearer " + api.register(new Api.Credentials("Other", "other@example.com", "password123")).get("token");
    var request = new Api.BookingRequest("concert-one", "gold", 3, List.of(), java.util.UUID.randomUUID());
    var confirmed = api.book(auth, request);
    assertEquals(5520, confirmed.booking().total());
    assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
        () -> api.cancel(other, confirmed.booking().id())).getStatusCode());
    Api restarted = create();
    String renewed = "Bearer " + restarted.login(customer).get("token");
    assertEquals(confirmed.booking().id(), restarted.book(renewed, request).booking().id());
    assertEquals(97, restarted.eventView("concert-one").options().get(1).available());
    restarted.logout(renewed);
    assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class,
        () -> restarted.bookings(renewed)).getStatusCode());
  }

  @Test void movieTimesFeesAndLimitsAreConsistent() throws Exception {
    Api api = create();
    String auth = "Bearer " + api.register(new Api.Credentials("Guest", "guest@example.com", "password123")).get("token");
    var show = api.eventView("movie-one").options().get(0);
    assertEquals(10, show.startsAt().getHour());
    var ticket = api.book(auth, new Api.BookingRequest("movie-one", "matinee", 1, List.of("A1")));
    assertEquals(show.startsAt(), ticket.startsAt());
    assertEquals(show.option().price() + show.fee(), ticket.booking().total());
    assertThrows(ResponseStatusException.class, () -> api.book(auth, new Api.BookingRequest(
        "movie-one", "matinee", 7, List.of("B1","B2","B3","B4","B5","B6","B7"))));
    assertFalse(api.cancel(auth, ticket.booking().id()).cancellable());
  }
  private Api create() throws Exception {Api api=new Api(new ObjectMapper().findAndRegisterModules(),dir.resolve("eventmate.json").toString());api.init();return api;}
  @Test void seatsCannotBeSoldTwiceAndCancellationRestoresThem() throws Exception {
    Api api=create();String token=(String)api.register(new Api.Credentials("Customer","customer@example.com","password123")).get("token");String auth="Bearer "+token;
    assertEquals(8,api.events().size());
    Api.BookingView first=api.book(auth,new Api.BookingRequest("movie-one","matinee",2,List.of("A1","A2")));
    assertEquals(2,first.booking().quantity());assertEquals(48,api.eventView("movie-one").options().get(0).available());
    assertThrows(ResponseStatusException.class,()->api.book(auth,new Api.BookingRequest("movie-one","matinee",1,List.of("A1"))));
    api.cancel(auth,first.booking().id());assertEquals(50,api.eventView("movie-one").options().get(0).available());
    assertEquals(50,create().eventView("movie-one").options().get(0).available());
  }
  @Test void authorizationAndQuantityAreChecked() throws Exception {
    Api api=create();ResponseStatusException unauthorized=assertThrows(ResponseStatusException.class,()->api.book(null,new Api.BookingRequest("concert-one","general",1,List.of())));assertEquals(HttpStatus.UNAUTHORIZED,unauthorized.getStatusCode());
    String token=(String)api.register(new Api.Credentials("Customer","customer@example.com","password123")).get("token");
    ResponseStatusException invalid=assertThrows(ResponseStatusException.class,()->api.book("Bearer "+token,new Api.BookingRequest("concert-one","general",11,List.of())));assertEquals(HttpStatus.BAD_REQUEST,invalid.getStatusCode());
  }
}
