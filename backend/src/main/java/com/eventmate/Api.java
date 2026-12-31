package com.eventmate;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.file.*;
import java.security.SecureRandom;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController @RequestMapping("/api") @CrossOrigin(origins="http://localhost:3000")
public class Api {
  public record Option(String id,String name,int price,int capacity,boolean seatSelection) {}
  public record Event(String id,String title,String category,String type,String image,LocalDateTime startsAt,String venue,String description,List<Option> options) {}
  public record User(String id,String name,String email,String salt,String hash,String role) {}
  public record Booking(String id,String userId,String eventId,String optionId,int quantity,List<String> seats,int total,String status,Instant createdAt,UUID requestId) {}
  public record Credentials(String name,String email,String password) {}
  public record ProfileUpdate(String name) {}
  public record ChatRequest(String message) {}
  public record BookingRequest(String eventId,String optionId,int quantity,List<String> seats,UUID requestId) {
    public BookingRequest(String eventId, String optionId, int quantity, List<String> seats) {
      this(eventId, optionId, quantity, seats, null);
    }
  }
  public record OptionView(Option option,int available,List<String> takenSeats,LocalDateTime startsAt,
      int fee,int limit,boolean upcoming,boolean bookable) {}
  public record EventView(Event event,List<OptionView> options) {}
  public record BookingView(Booking booking,Event event,Option option,LocalDateTime startsAt,boolean cancellable) {}
  public static class Data { public List<Event> events=new ArrayList<>(); public List<User> users=new ArrayList<>(); public List<Booking> bookings=new ArrayList<>(); }
  private final ObjectMapper mapper; private final Path file; private final SecureRandom random=new SecureRandom(); private final Map<String,String> sessions=new HashMap<>(); private Data data;
  @Value("${EVENTMATE_ADMIN_EMAIL:}") private String adminEmail;
  public Api(ObjectMapper mapper,@Value("${eventmate.data-file}") String file){this.mapper=mapper;this.file=Path.of(file).toAbsolutePath();}
  @PostConstruct public synchronized void init() throws Exception { if(Files.exists(file))data=mapper.readValue(file.toFile(),Data.class);else{data=new Data();seed();save(data);} }
  private void seed(){LocalDate base=LocalDate.now(VENUE_ZONE).plusDays(14);
    addSeed("movie-one","Cinema Premiere","Movie","cineplex","PVR Cinemas, Mumbai",base, "A new film on the big screen.","https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1000",List.of(new Option("matinee","10:00 AM",300,50,true),new Option("afternoon","01:30 PM",350,50,true),new Option("evening","06:30 PM",450,50,true)));
    addSeed("concert-one","Live Music Night","Concert","concert","City Arena, Mumbai",base.plusDays(2),"An evening of live music and local performers.","https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1000",List.of(new Option("vip","VIP",3000,50,false),new Option("gold","Gold",1800,100,false),new Option("general","General",900,200,false)));
    addSeed("sports-one","Cricket Match","Sports","sports","City Stadium, Mumbai",base.plusDays(4),"Watch an exciting cricket match live.","https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=1000",List.of(new Option("vip","VIP Pavilion",2500,50,false),new Option("east","East Stand",1200,100,false),new Option("west","West Stand",800,100,false)));
    addSeed("comedy-one","Stand-up Comedy","Comedy","comedy","Arts Hall, Mumbai",base.plusDays(6),"An evening of stand-up comedy.","https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=1000",List.of(new Option("front","Front Row",1500,30,false),new Option("middle","Middle Row",1000,70,false),new Option("back","Back Row",800,100,false)));
    addSeed("movie-two","Weekend Cinema","Movie","cineplex","INOX, Andheri",base.plusDays(8),"A weekend film screening.","https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1000",List.of(new Option("matinee","11:00 AM",300,50,true),new Option("evening","07:00 PM",400,50,true)));
    addSeed("concert-two","Indie Concert","Concert","concert","Open Air Stage, Pune",base.plusDays(10),"Discover independent artists.","https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1000",List.of(new Option("premium","Premium",1600,80,false),new Option("general","General",700,180,false)));
    addSeed("sports-two","Football Night","Sports","sports","Arena, Pune",base.plusDays(12),"A live football fixture.","https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1000",List.of(new Option("premium","Premium",1500,60,false),new Option("standard","Standard",600,160,false)));
    addSeed("comedy-two","Comedy Showcase","Comedy","comedy","Theatre, Pune",base.plusDays(14),"New voices on the comedy stage.","https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=1000",List.of(new Option("front","Front Row",1000,40,false),new Option("general","General",500,120,false)));
  }
  private void addSeed(String id,String title,String category,String type,String venue,LocalDate day,String description,String image,List<Option> options){data.events.add(new Event(id,title,category,type,image,day.atTime(18,30),venue,description,options));}

  // All records are immutable. Publish a changed snapshot only after the file
  // was replaced successfully, so failed writes never consume seats in memory.
  private void commit(java.util.function.Consumer<Data> change) {
    Data next = new Data();
    next.events.addAll(data.events);
    next.users.addAll(data.users);
    next.bookings.addAll(data.bookings);
    change.accept(next);
    save(next);
    data = next;
  }

  private void save(Data snapshot) {
    try {
      Files.createDirectories(file.getParent());
      Path temp = Files.createTempFile(file.getParent(), "eventmate-", ".tmp");
      try {
        mapper.writeValue(temp.toFile(), snapshot);
        try {
          Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (AtomicMoveNotSupportedException ex) {
          Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
        }
      } finally {
        Files.deleteIfExists(temp);
      }
    } catch (java.io.IOException ex) {
      throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to save changes. Please try again.", ex);
    }
  }

  private String token(){byte[] b=new byte[32];random.nextBytes(b);return Base64.getUrlEncoder().withoutPadding().encodeToString(b);}
  private String hash(String password,String salt){try{byte[] b=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(password.toCharArray(),Base64.getDecoder().decode(salt),120000,256)).getEncoded();return Base64.getEncoder().encodeToString(b);}catch(Exception e){throw new IllegalStateException(e);}}
  private User user(String auth){String id=auth!=null&&auth.startsWith("Bearer ")?sessions.get(auth.substring(7)):null;return data.users.stream().filter(u->u.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in required"));}
  private User admin(String auth){User u=user(auth);if(!"ADMIN".equals(u.role()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admin required");return u;}
  private Event event(String id){return data.events.stream().filter(e->e.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Event not found"));}
  private Option option(Event event,String id){return event.options().stream().filter(o->o.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose a valid section or showtime"));}

  private static final int FEE = 40;
  private static final ZoneId VENUE_ZONE = ZoneId.of("Asia/Kolkata");
  private static final DateTimeFormatter SHOW_TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

  private LocalDateTime start(Event event, Option option) {
    // Existing movie options store the showtime in the label. A single admin
    // screening uses the event timestamp instead.
    if (option.seatSelection() && option.name().matches("\\d{1,2}:\\d{2} [AP]M")) {
      return event.startsAt().toLocalDate().atTime(LocalTime.parse(option.name(), SHOW_TIME));
    }
    return event.startsAt();
  }

  private OptionView inventory(Event event, Option option) {
    int remaining = option.capacity();
    List<String> seats = new ArrayList<>();
    for (Booking booking : data.bookings) {
      if ("CONFIRMED".equals(booking.status()) && booking.eventId().equals(event.id())
          && booking.optionId().equals(option.id())) {
        remaining -= booking.quantity();
        seats.addAll(booking.seats());
      }
    }
    LocalDateTime startsAt = start(event, option);
    boolean open = startsAt.isAfter(LocalDateTime.now(VENUE_ZONE));
    return new OptionView(option, remaining, seats, startsAt, FEE, option.seatSelection() ? 6 : 10,
        open, open && remaining > 0);
  }

  private EventView view(Event event) {
    return new EventView(event, event.options().stream().map(o -> inventory(event, o)).toList());
  }

  private BookingView view(Booking booking) {
    Event event = event(booking.eventId());
    Option option = option(event, booking.optionId());
    LocalDateTime startsAt = start(event, option);
    boolean cancellable = "CONFIRMED".equals(booking.status()) && startsAt.isAfter(LocalDateTime.now(VENUE_ZONE));
    return new BookingView(booking, event, option, startsAt, cancellable);
  }
  @GetMapping("/events") public synchronized List<EventView> events(){return data.events.stream().map(this::view).toList();}
  @GetMapping("/events/{id}") public synchronized EventView eventView(@PathVariable String id){return view(event(id));}
  @PostMapping("/auth/register") public synchronized Map<String,Object> register(@RequestBody Credentials c){String email=c.email()==null?"":c.email().trim().toLowerCase(Locale.ROOT);if(c.name()==null||c.name().isBlank()||!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")||c.password()==null||c.password().length()<8)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Name, valid email and password of 8 or more characters required");if(data.users.stream().anyMatch(u->u.email().equals(email)))throw new ResponseStatusException(HttpStatus.CONFLICT,"Email already registered");byte[] b=new byte[16];random.nextBytes(b);String salt=Base64.getEncoder().encodeToString(b);User u=new User(UUID.randomUUID().toString(),c.name().trim(),email,salt,hash(c.password(),salt),email.equalsIgnoreCase(adminEmail)?"ADMIN":"USER");commit(next -> next.users.add(u));return session(u);}
  @PostMapping("/auth/login") public synchronized Map<String,Object> login(@RequestBody Credentials c){String email=c.email()==null?"":c.email().trim().toLowerCase(Locale.ROOT);User u=data.users.stream().filter(x->x.email().equals(email)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid credentials"));if(c.password()==null||!u.hash().equals(hash(c.password(),u.salt())))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid credentials");return session(u);}
  private Map<String,Object> session(User u){String t=token();sessions.put(t,u.id());return Map.of("token",t,"name",u.name(),"email",u.email(),"role",u.role());}
  @PostMapping("/auth/logout")
  public synchronized void logout(@RequestHeader(value="Authorization", required=false) String auth) {
    if (auth != null && auth.startsWith("Bearer ")) sessions.remove(auth.substring(7));
  }
  @GetMapping("/me") public synchronized Map<String,Object> me(@RequestHeader(value="Authorization",required=false) String auth){User u=user(auth);return Map.of("name",u.name(),"email",u.email(),"role",u.role());}
  @PutMapping("/me") public synchronized Map<String,Object> updateMe(@RequestHeader(value="Authorization",required=false) String auth,@RequestBody ProfileUpdate change){User u=user(auth);if(change.name()==null||change.name().isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Name required");User updated=new User(u.id(),change.name().trim(),u.email(),u.salt(),u.hash(),u.role());commit(next -> next.users.set(next.users.indexOf(u),updated));return me(auth);}
  @PostMapping("/chat/ask") public synchronized String chat(@RequestBody ChatRequest request){String message=request.message()==null?"":request.message().toLowerCase(Locale.ROOT);if(message.contains("movie")||message.contains("cinema"))return "Browse Movies under Events, choose a showtime, then select your seats.";if(message.contains("cancel"))return "Open My Bookings and select Cancel booking before the event begins.";if(message.contains("ticket")||message.contains("booking"))return "Choose an event and section or showtime. Review the total, confirm, then find your ticket in My Bookings.";return "I can help with movies, tickets and cancellations. Browse Events to see what is available.";}
  @GetMapping("/bookings") public synchronized List<BookingView> bookings(@RequestHeader(value="Authorization",required=false) String auth){User u=user(auth);return data.bookings.stream().filter(b->b.userId().equals(u.id())).map(this::view).toList();}
  @GetMapping("/bookings/{id}") public synchronized BookingView booking(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable String id){User u=user(auth);Booking b=data.bookings.stream().filter(x->x.id().equals(id)&&x.userId().equals(u.id())).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Booking not found"));return view(b);}

  @PostMapping("/bookings")
  public synchronized BookingView book(@RequestHeader(value="Authorization", required=false) String auth,
                                        @RequestBody BookingRequest request) {
    User customer = user(auth);
    Event event = event(request.eventId());
    Option option = option(event, request.optionId());
    List<String> seats = request.seats() == null ? List.of() : request.seats();
    int quantity = request.quantity();

    // A lost response can be retried without reserving a second block of tickets.
    if (request.requestId() != null) {
      for (Booking prior : data.bookings) {
        if (prior.userId().equals(customer.id()) && request.requestId().equals(prior.requestId())) {
          if (!prior.eventId().equals(event.id()) || !prior.optionId().equals(option.id())
              || prior.quantity() != quantity || !prior.seats().equals(seats)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This checkout has already been used");
          }
          return view(prior);
        }
      }
    }

    OptionView stock = inventory(event, option);
    if (quantity < 1 || quantity > stock.limit()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose 1 to " + stock.limit() + " tickets");
    }
    if (!stock.upcoming()) throw new ResponseStatusException(HttpStatus.CONFLICT, "This event has started");
    if (stock.available() < quantity) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "There are only " + stock.available() + " tickets left");
    }
    if (option.seatSelection()) {
      if (seats.size() != quantity || new HashSet<>(seats).size() != seats.size()) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different seat for each ticket");
      }
      for (String seat : seats) {
        if (seat == null || !seat.matches("[A-E](10|[1-9])")
            || (seat.charAt(0) - 'A') * 10 + Integer.parseInt(seat.substring(1)) > option.capacity()) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a seat on the seating chart");
        }
        if (stock.takenSeats().contains(seat)) {
          throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat " + seat + " has already been booked");
        }
      }
    } else if (!seats.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This section does not use assigned seats");
    }
    int total = Math.multiplyExact(Math.addExact(option.price(), stock.fee()), quantity);
    Booking booking = new Booking(UUID.randomUUID().toString(), customer.id(), event.id(), option.id(),
        quantity, List.copyOf(seats), total, "CONFIRMED", Instant.now(), request.requestId());
    commit(next -> next.bookings.add(booking));
    return view(booking);
  }

  @PostMapping("/bookings/{id}/cancel")
  public synchronized BookingView cancel(@RequestHeader(value="Authorization", required=false) String auth,
                                          @PathVariable String id) {
    BookingView current = booking(auth, id);
    if (!current.cancellable()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking can no longer be cancelled");
    }
    Booking b = current.booking();
    Booking cancelled = new Booking(b.id(), b.userId(), b.eventId(), b.optionId(), b.quantity(),
        b.seats(), b.total(), "CANCELLED", b.createdAt(), b.requestId());
    commit(next -> next.bookings.set(next.bookings.indexOf(b), cancelled));
    return view(cancelled);
  }
  @GetMapping("/admin/summary") public synchronized Map<String,Object> summary(@RequestHeader(value="Authorization",required=false) String auth){admin(auth);return Map.of("users",data.users.size(),"events",data.events.size(),"bookings",data.bookings.stream().filter(b->b.status().equals("CONFIRMED")).count(),"revenue",data.bookings.stream().filter(b->b.status().equals("CONFIRMED")).mapToLong(Booking::total).sum());}
  @GetMapping("/admin/users") public synchronized List<Map<String,String>> users(@RequestHeader(value="Authorization",required=false) String auth){admin(auth);return data.users.stream().map(u->Map.of("id",u.id(),"name",u.name(),"email",u.email(),"role",u.role())).toList();}
  @DeleteMapping("/admin/users/{id}") public synchronized void deleteUser(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable String id){User actor=admin(auth);if(actor.id().equals(id))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Cannot delete your own account");User victim=data.users.stream().filter(u->u.id().equals(id)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));commit(next -> {
      next.users.remove(victim);
      next.bookings.removeIf(b -> b.userId().equals(id));
    });
    sessions.entrySet().removeIf(x -> x.getValue().equals(id));
  }

  @PostMapping("/admin/events")
  public synchronized EventView createEvent(@RequestHeader(value="Authorization", required=false) String auth,
                                            @RequestBody Event e) {
    admin(auth);
    boolean movie = "Movie".equals(e.category());
    if (e.title() == null || e.title().isBlank() || e.title().length() > 120
        || e.venue() == null || e.venue().isBlank() || e.venue().length() > 150
        || e.category() == null || !Set.of("Movie", "Concert", "Sports", "Comedy").contains(e.category())
        || e.startsAt() == null || !e.startsAt().isAfter(LocalDateTime.now(VENUE_ZONE))
        || e.options() == null || e.options().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter an event, venue, future date and ticket options");
    }
    Set<String> ids = new HashSet<>();
    for (Option o : e.options()) {
      if (o == null || o.id() == null || !o.id().matches("[a-zA-Z0-9_-]{1,60}") || !ids.add(o.id())
          || o.name() == null || o.name().isBlank() || movie != o.seatSelection()
          || o.price() < 0 || o.price() > 10000000 || o.capacity() < 1 || o.capacity() > (movie ? 50 : 100000)) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check the ticket prices, sections and capacity");
      }
      try {
        if (!start(e, o).isAfter(LocalDateTime.now(VENUE_ZONE))) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a future showtime");
        }
      } catch (java.time.format.DateTimeParseException ex) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid showtime");
      }
    }
    Event created = new Event(UUID.randomUUID().toString(), e.title().trim(), e.category(),
        movie ? "cineplex" : e.category().toLowerCase(Locale.ROOT), e.image(), e.startsAt(),
        e.venue().trim(), e.description(), List.copyOf(e.options()));
    commit(next -> next.events.add(created));
    return view(created);
  }
}
