package com.grupozafiro.repository;

import com.grupozafiro.entity.GalleryItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GalleryItemRepository extends JpaRepository<GalleryItem, Long> {
    List<GalleryItem> findAllByOrderByDisplayOrderAsc();
    List<GalleryItem> findByVenueSlugOrderByDisplayOrderAsc(String venueSlug);
}
