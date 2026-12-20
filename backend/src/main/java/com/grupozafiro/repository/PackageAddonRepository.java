package com.grupozafiro.repository;

import com.grupozafiro.entity.PackageAddon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PackageAddonRepository extends JpaRepository<PackageAddon, Long> {
    List<PackageAddon> findByActiveTrueOrderByIdAsc();

    @Query("SELECT a FROM PackageAddon a WHERE a.active = true AND (a.venue IS NULL OR a.venue.slug = :venueSlug) ORDER BY a.id ASC")
    List<PackageAddon> findActiveForVenue(@Param("venueSlug") String venueSlug);
}
