package com.grupozafiro.repository;

import com.grupozafiro.entity.Venue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VenueRepository extends JpaRepository<Venue, Long> {
    Optional<Venue> findBySlug(String slug);
}
