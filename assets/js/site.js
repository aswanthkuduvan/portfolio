(() => {
  'use strict'

  const root = document.documentElement
  root.classList.remove('no-script')

  const header = document.querySelector('.masthead')
  const navigation = document.querySelector('#primary-navigation')
  const menu = document.querySelector('.menu-toggle')
  const navLinks = [...navigation.querySelectorAll('a')]
  const sections = navLinks.map(link => document.querySelector(link.hash))
  const progress = header.querySelector('.scroll-progress')
  const projects = [...document.querySelectorAll('[data-project]')]
  const projectSection = document.querySelector('#projects')
  const index = document.querySelector('.exhibit-index')
  const indexItems = [...index.querySelectorAll('a')]
  const dock = document.querySelector('.exhibit-dock')
  const currentNumber = dock.querySelector('[data-current-number]')
  const currentName = dock.querySelector('[data-current-name]')
  let activeSection, activeProject, viewportFrame
  let lenis
  let reel
  let reelProject = 0

  function closeMenu() {
    navigation.classList.remove('open')
    menu.setAttribute('aria-expanded', 'false')
    menu.setAttribute('aria-label', 'Open menu')
  }

  menu.addEventListener('click', () => {
    if (menu.getAttribute('aria-expanded') === 'true') {
      closeMenu()
    } else {
      navigation.classList.add('open')
      menu.setAttribute('aria-expanded', 'true')
      menu.setAttribute('aria-label', 'Close menu')
    }
  })

  matchMedia('(min-width: 901px)').addEventListener('change', closeMenu)
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (index.open) {
      index.open = false
      index.querySelector('summary').focus({ preventScroll: true })
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      closeMenu()
      menu.focus()
    }
  })
  document.addEventListener('click', event => {
    if (!index.contains(event.target)) index.open = false
  })

  function scrollToTarget(target, { immediate = false } = {}) {
    const firstSlides = projects.slice(0, 2)
    const indexInReel = firstSlides.indexOf(target)
    const offset = header.offsetHeight + (projects.includes(target) ? dock.offsetHeight + 4 : 12)
    const top = reel && indexInReel > -1
      ? (indexInReel === 0 ? reel.start + 1 : reel.end - 1)
      : Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset)
    if (lenis) {
      lenis.scrollTo(top, { immediate, onComplete: () => target.focus({ preventScroll: true }) })
    } else {
      window.scrollTo({ top, behavior: 'instant' })
      target.focus({ preventScroll: true })
    }
    requestUpdate()
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]')
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const target = document.getElementById(link.hash.slice(1))
    if (!target) return
    event.preventDefault()
    if (link.hash !== location.hash) history.pushState(null, '', link.hash)
    closeMenu()
    index.open = false
    scrollToTarget(target, { immediate: link.classList.contains('skip-to-main') })
  })

  function followHash() {
    const target = document.getElementById(location.hash.slice(1))
    if (target) scrollToTarget(target, { immediate: true })
  }
  window.addEventListener('hashchange', followHash)

  function requestUpdate() {
    if (!viewportFrame) viewportFrame = requestAnimationFrame(updateViewport)
  }

  function updateViewport() {
    viewportFrame = 0
    const y = window.scrollY
    const view = innerHeight
    const pageLength = root.scrollHeight - view
    const sectionLine = Math.max(header.offsetHeight + 20, view * .36)
    let section = sections[0]
    for (const candidate of sections) {
      if (candidate.getBoundingClientRect().top <= sectionLine) section = candidate
    }
    if (pageLength > 0 && y >= pageLength - 3) section = sections.at(-1)

    const workBox = projectSection.getBoundingClientRect()
    let project = projects[0]
    if (workBox.top < view && workBox.bottom > 0) {
      const projectLine = Math.max(view * .52, header.offsetHeight + dock.offsetHeight + 20)
      const inReel = reel && y <= reel.end + 2
      if (inReel) {
        project = projects[y < reel.start - 2 ? 0 : reelProject]
      } else {
        for (const candidate of projects) {
          if (candidate.getBoundingClientRect().top <= projectLine) project = candidate
        }
      }
      const start = header.offsetHeight + dock.offsetHeight
      const total = Math.max(1, workBox.height - (view - start))
      dock.dataset.reel = String(Boolean(inReel))
      dock.style.setProperty('--exhibit-progress', Math.max(0, Math.min(1, (start - workBox.top) / total)))
    }

    header.classList.toggle('masthead-glass', y > 25)
    progress.style.transform = 'scaleX(' + (pageLength > 0 ? y / pageLength : 0) + ')'

    if (section !== activeSection) {
      navLinks.forEach(link => {
        if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
      activeSection = section
    }

    if (project !== activeProject) {
      currentNumber.textContent = project.dataset.project
      currentName.textContent = project.dataset.name
      dock.style.setProperty('--project-accent', project.style.getPropertyValue('--project-accent'))
      indexItems.forEach(link => {
        if (link.hash === '#' + project.id) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
      activeProject = project
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', requestUpdate, { passive: true })
  document.querySelector('#footer-year').textContent = new Date().getFullYear()
  requestUpdate()
  if (location.hash) requestAnimationFrame(followHash)

  const copy = document.querySelector('.contact-email button')
  const status = document.querySelector('.copy-status')
  copy.addEventListener('click', async () => {
    const email = document.querySelector('.contact-email a').textContent.trim()
    try {
      await navigator.clipboard.writeText(email)
      status.textContent = 'Email address copied.'
    } catch {
      status.textContent = 'Select the email address to copy it.'
    }
  })

  window.portfolio = {
    requestUpdate,
    followHash,
    setLenis(value) { lenis = value },
    setReel(value) { reel = value; requestUpdate() },
    setReelProject(value) {
      reelProject = value
      requestUpdate()
    },
  }
})()
