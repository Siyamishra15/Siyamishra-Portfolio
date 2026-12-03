"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const revealTargets = document.querySelectorAll("[data-reveal]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -35px 0px", threshold: 0.1 });

    revealTargets.forEach((target) => {
      target.classList.add("reveal");
      revealObserver.observe(target);
    });
  }

  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#primary-navigation");
  const projectFilters = document.querySelector(".project-filters");
  const projectCards = Array.from(document.querySelectorAll(".project-card"));
  const projectFilterStatus = document.querySelector(".project-filter-status");
  const projectTrack = document.querySelector("#project-track");
  const projectCarouselViewport = document.querySelector("#project-carousel-viewport");
  const projectSlideStatus = document.querySelector(".project-slide-status");
  const previousProjectButton = document.querySelector("[data-project-previous]");
  const nextProjectButton = document.querySelector("[data-project-next]");

  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("is-open", !isExpanded);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        navigation.classList.remove("is-open");
      }
    });
  }

  if (
    projectFilters &&
    projectCards.length > 0 &&
    projectFilterStatus &&
    projectTrack &&
    projectCarouselViewport &&
    projectSlideStatus &&
    previousProjectButton &&
    nextProjectButton
  ) {
    let currentStartIndex = 0;
    let pointerStartX = null;

    const getVisibleCards = () => projectCards.filter((card) => !card.hidden);
    const getCardsPerPage = () => {
      const configuredCount = Number.parseInt(
        getComputedStyle(projectTrack).getPropertyValue("--projects-per-page"),
        10,
      );
      return Number.isNaN(configuredCount) || configuredCount < 1 ? 1 : configuredCount;
    };

    const updateCarousel = () => {
      const visibleCards = getVisibleCards();
      const cardsPerPage = getCardsPerPage();
      const lastStartIndex = Math.floor(Math.max(visibleCards.length - 1, 0) / cardsPerPage) * cardsPerPage;
      currentStartIndex = Math.min(
        Math.floor(currentStartIndex / cardsPerPage) * cardsPerPage,
        lastStartIndex,
      );
      const currentPage = currentStartIndex / cardsPerPage;
      projectTrack.style.transform = `translateX(-${currentPage * 100}%)`;

      visibleCards.forEach((card, index) => {
        const title = card.querySelector("h3").textContent.replace(/\s+/g, " ").trim();
        card.setAttribute("role", "group");
        card.setAttribute("aria-roledescription", "slide");
        card.setAttribute("aria-label", `Project ${index + 1} of ${visibleCards.length}: ${title}`);
        const isCurrentPage = index >= currentStartIndex && index < currentStartIndex + cardsPerPage;
        card.setAttribute("aria-hidden", String(!isCurrentPage));
        card.toggleAttribute("inert", !isCurrentPage);
      });

      projectCards.filter((card) => card.hidden).forEach((card) => {
        card.setAttribute("aria-hidden", "true");
        card.setAttribute("inert", "");
      });

      const lastVisibleIndex = Math.min(currentStartIndex + cardsPerPage, visibleCards.length);
      if (visibleCards.length === 0) {
        projectSlideStatus.textContent = "No projects match this category";
      } else if (cardsPerPage === 1) {
        const title = visibleCards[currentStartIndex].querySelector("h3").textContent.replace(/\s+/g, " ").trim();
        projectSlideStatus.textContent = `Project ${currentStartIndex + 1} of ${visibleCards.length} · ${title}`;
      } else {
        projectSlideStatus.textContent = `Projects ${currentStartIndex + 1}–${lastVisibleIndex} of ${visibleCards.length}`;
      }
      previousProjectButton.disabled = currentStartIndex === 0;
      nextProjectButton.disabled = currentStartIndex + cardsPerPage >= visibleCards.length;
    };

    const moveByPage = (direction) => {
      const cardsPerPage = getCardsPerPage();
      const lastStartIndex = Math.floor(Math.max(getVisibleCards().length - 1, 0) / cardsPerPage) * cardsPerPage;
      currentStartIndex = Math.max(0, Math.min(currentStartIndex + direction * cardsPerPage, lastStartIndex));
      updateCarousel();
    };

    previousProjectButton.addEventListener("click", () => moveByPage(-1));
    nextProjectButton.addEventListener("click", () => moveByPage(1));

    projectCarouselViewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        moveByPage(event.key === "ArrowRight" ? 1 : -1);
      }
    });

    projectCarouselViewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      pointerStartX = event.clientX;
      projectCarouselViewport.setPointerCapture(event.pointerId);
    });

    projectCarouselViewport.addEventListener("pointerup", (event) => {
      if (pointerStartX === null) {
        return;
      }
      const distance = event.clientX - pointerStartX;
      pointerStartX = null;
      if (Math.abs(distance) > 48) {
        moveByPage(distance < 0 ? 1 : -1);
      }
    });

    projectCarouselViewport.addEventListener("pointercancel", () => {
      pointerStartX = null;
    });

    projectFilters.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) {
        return;
      }

      const selectedFilter = event.target.closest("button[data-filter]");
      if (!selectedFilter) {
        return;
      }

      const filter = selectedFilter.getAttribute("data-filter");
      if (!filter) {
        return;
      }

      let visibleCount = 0;
      projectCards.forEach((card) => {
        const categories = card.getAttribute("data-categories").split(" ");
        const isVisible = filter === "all" || categories.includes(filter);
        card.hidden = !isVisible;
        if (isVisible) {
          visibleCount += 1;
        }
      });

      projectFilters.querySelectorAll("button[data-filter]").forEach((button) => {
        const isActive = button === selectedFilter;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });

      projectFilterStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? "project" : "projects"}`;
      currentStartIndex = 0;
      updateCarousel();
    });

    window.addEventListener("resize", updateCarousel);
    updateCarousel();
  }
});
