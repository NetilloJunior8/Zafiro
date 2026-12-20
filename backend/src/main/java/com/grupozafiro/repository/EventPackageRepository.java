package com.grupozafiro.repository;

import com.grupozafiro.entity.EventPackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventPackageRepository extends JpaRepository<EventPackage, Long> {
    List<EventPackage> findByActiveTrueOrderByDisplayOrderAsc();
    List<EventPackage> findByVenueSlugAndActiveTrueOrderByDisplayOrderAsc(String venueSlug);
    List<EventPackage> findAllByOrderByVenueIdAscDisplayOrderAsc();
    Optional<EventPackage> findBySlug(String slug);
}
