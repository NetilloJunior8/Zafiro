package com.grupozafiro.repository;

import com.grupozafiro.entity.BookedDate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BookedDateRepository extends JpaRepository<BookedDate, Long> {
    List<BookedDate> findByVenueSlugAndEventDateStartingWithOrderByEventDateAsc(String venueSlug, String yearMonthPrefix);
    Optional<BookedDate> findByVenueSlugAndEventDate(String venueSlug, String eventDate);
    List<BookedDate> findAllByOrderByEventDateAsc();
}
