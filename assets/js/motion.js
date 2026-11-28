(() => {
  'use strict'

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const vendorPath = new URL('../vendor/', document.currentScript.src)
  const scripts = new Map()

  function load(name) {
    if (!scripts.has(name)) {
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = new URL(name, vendorPath)
        script.onload = resolve
        script.onerror = reject
        document.head.append(script)
      })
      scripts.set(name, promise)
    }
    return scripts.get(name)
  }

  function splitHeading(heading) {
    if (heading.dataset.split) return [...heading.querySelectorAll('.motion-word')]
    heading.dataset.split = 'true'
    heading.setAttribute('aria-label', heading.innerText.replace(/\s+/g, ' ').trim())
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    const words = []
    for (const node of nodes) {
      const fragment = document.createDocumentFragment()
      for (const word of node.textContent.split(/(\s+)/)) {
        if (!word) continue
        if (!word.trim()) {
          fragment.append(word)
        } else {
          const clip = document.createElement('span')
          const span = document.createElement('span')
          clip.className = 'motion-clip'
          clip.setAttribute('aria-hidden', 'true')
          span.className = 'motion-word'
          span.textContent = word
          clip.append(span)
          fragment.append(clip)
          words.push(span)
        }
      }
      node.replaceWith(fragment)
    }
    return words
  }

  function sectionMotion(gsap) {
    const callbacks = new Map()
    const animations = []
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        for (const run of callbacks.get(entry.target)) run()
        callbacks.delete(entry.target)
      }
    }, { rootMargin: '0px 0px -6%' })
    const onArrival = (element, run) => {
      if (element.getBoundingClientRect().top < innerHeight * .82) return
      if (!callbacks.has(element)) {
        callbacks.set(element, [])
        observer.observe(element)
      }
      callbacks.get(element).push(run)
    }
    const reveal = (targets, from) => {
      animations.push(gsap.from(targets, {
        ...from, duration: from.duration || .7, ease: 'power3.out',
        clearProps: 'transform,opacity,clipPath',
      }))
    }

    for (const heading of document.querySelectorAll('main h2, .work-stories h3')) {
      onArrival(heading, () => {
        reveal(splitHeading(heading), { yPercent: 106, rotateX: -24, stagger: .05, duration: .78 })
      })
    }

    const about = document.querySelector('.about-grid')
    onArrival(about, () => {
      reveal(about.querySelectorAll('.about-copy p'), { y: 24, stagger: .105 })
    })
    for (const fact of about.querySelectorAll('.fact')) {
      onArrival(fact, () => reveal(fact, { y: 22, scale: .96 }))
    }
    for (const counter of about.querySelectorAll('[data-count]')) {
      const suffix = counter.dataset.suffix || ''
      const total = Number(counter.dataset.count)
      onArrival(counter, () => {
        const value = { count: 0 }
        animations.push(gsap.to(value, {
          count: total, duration: .85, ease: 'power2.out', snap: { count: 1 },
          onUpdate: () => { counter.textContent = value.count + suffix },
          onInterrupt: () => { counter.textContent = total + suffix },
        }))
      })
    }

    for (const group of document.querySelectorAll('.skill-group')) {
      onArrival(group, () => {
        reveal(group.querySelectorAll('li'), { y: 24, scale: .92, rotateX: -20, stagger: .07 })
      })
    }
    const services = document.querySelector('.service-list')
    onArrival(services, () => reveal(services.children, { x: -19, rotateX: -12, stagger: .075 }))
    const contact = document.querySelector('.contact-content')
    const actions = contact.querySelectorAll('.contact-email, .primary-button, .socials a')
    onArrival(contact.querySelector('.contact-email'), () => reveal(actions, { y: 16, stagger: .065 }))

    for (const line of document.querySelectorAll('[data-line]')) {
      if (line.classList.contains('hero-foot')) continue
      onArrival(line, () => {
        animations.push(gsap.fromTo(line, { '--line-progress': 0 }, {
          '--line-progress': 1, duration: .86, ease: 'power3.out', clearProps: '--line-progress',
        }))
      })
    }

    for (const stage of document.querySelectorAll('.work-stage')) {
      onArrival(stage, () => {
        const browser = stage.querySelector('.work-browser')
        const figure = stage.querySelector('.work-object')
        const split = stage.closest('.reverse, .poster-earthpot')
        reveal(browser, { clipPath: split ? 'inset(0 26% 0 0)' : 'inset(0 0 0 26%)', scale: .95, duration: .9 })
        reveal(figure, { opacity: .58, y: 26, scale: .92, duration: .75 })
      })
    }
    return () => {
      observer.disconnect()
      animations.forEach(animation => {
        animation.progress(1).kill()
      })
    }
  }

  function parallaxMotion(gsap) {
    const hero = document.querySelector('.hero')
    const portrait = hero.querySelector('.portrait-scroll')
    gsap.to(portrait, {
      yPercent: 9, scale: 1.08, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    })
    gsap.to(hero, {
      '--hero-object-y': '35px', '--hero-object-rotate': '13deg', ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    })
    for (const stage of document.querySelectorAll('.work-stories .work-stage')) {
      const reverse = stage.closest('.reverse, .poster-carbon')
      gsap.fromTo(stage, {
        '--frame-scale': .94, '--frame-scroll': reverse ? '-13px' : '16px',
        '--object-scroll': '15px', '--number-shift': '-9%',
      }, {
        '--frame-scale': 1.055, '--frame-scroll': reverse ? '14px' : '-13px',
        '--object-scroll': '-18px', '--number-shift': '7%', ease: 'none',
        scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true },
      })
    }
  }

  function pinGallery(gsap, ScrollTrigger, app) {
    const reel = document.querySelector('.work-reel')
    const track = reel.querySelector('.work-track')
    const slides = [...track.children]
    const stages = slides.map(slide => slide.querySelector('.work-stage'))
    const dock = document.querySelector('.exhibit-dock')
    const indexSummary = dock.querySelector('summary')
    const toolbar = document.querySelector('.masthead')
    reel.classList.add('pinned')
    let activeIndex = -1

    function applyProgress(progress) {
      const next = progress < .5 ? 0 : 1
      if (next !== activeIndex) {
        if (activeIndex >= 0 && slides[activeIndex].contains(document.activeElement)) {
          indexSummary.focus({ preventScroll: true })
        }
        slides.forEach((slide, index) => { slide.inert = index !== next })
        activeIndex = next
        app.setReelProject(next)
      }
      stages.forEach((stage, index) => {
        const distance = Math.abs(index - progress)
        stage.style.setProperty('--frame-scale', 1.045 - distance * .11)
        stage.style.setProperty('--frame-scroll', (progress - index) * 21 + 'px')
        stage.style.setProperty('--object-scroll', (progress - index) * -28 + 'px')
        stage.style.setProperty('--number-shift', (progress - index) * 14 + '%')
      })
    }

    const animation = gsap.to(track, { xPercent: -100, ease: 'none' })
    const trigger = ScrollTrigger.create({
      trigger: reel, animation, pin: true, scrub: true, anticipatePin: 1,
      start: () => 'top ' + (toolbar.offsetHeight + dock.offsetHeight) + 'px',
      end: () => '+=' + Math.min(690, Math.max(435, innerHeight * .73)),
      onUpdate: self => applyProgress(self.progress),
      onRefresh: self => applyProgress(self.progress),
    })
    app.setReel(trigger)
    applyProgress(trigger.progress)
    return () => {
      app.setReel(null)
      reel.classList.remove('pinned')
      slides.forEach(slide => { slide.inert = false })
      for (const stage of stages) {
        for (const property of ['--frame-scale', '--frame-scroll', '--object-scroll', '--number-shift']) {
          stage.style.removeProperty(property)
        }
      }
    }
  }

  function pointerMotion() {
    const controller = new AbortController()
    const bindings = {
      '[data-perspective]': {
        '--rx': [0,-8,'deg'], '--ry': [11,0,'deg'], '--lx': [35,0,'px'], '--ly': [0,26,'px'],
        '--object-shift-x': [36,0,'px'], '--object-shift-y': [0,33,'px'], '--object-roll': [9,0,'deg'],
        '--phone-x': [-19,0,'px'], '--phone-y': [0,-16,'px'],
      },
      '.hero': { '--px': [26,0,'px'], '--py': [0,17,'px'], '--hero-object-x': [-36,0,'px'], '--object-roll': [12,0,'deg'] },
      '[data-magnetic], .hero-actions a, .header-cta, .contact-content .primary-button': { '--mx': [19,0,'px'], '--my': [0,13,'px'] },
      '.fact, .skill-group li': { '--rx': [0,-8,'deg'], '--ry': [9,0,'deg'] },
    }
    const options = { passive: true, signal: controller.signal }
    for (const [selector, variables] of Object.entries(bindings)) {
      for (const element of document.querySelectorAll(selector)) {
        let box
        const reset = () => {
          box = null
          for (const property of Object.keys(variables)) element.style.removeProperty(property)
        }
        controller.signal.addEventListener('abort', reset, { once: true })
        element.addEventListener('pointerenter', () => { box = element.getBoundingClientRect() }, options)
        element.addEventListener('pointermove', event => {
          if (event.pointerType !== 'mouse') return
          const rect = box || element.getBoundingClientRect()
          const x = Math.max(-.5, Math.min(.5, (event.clientX - rect.left) / rect.width - .5))
          const y = Math.max(-.5, Math.min(.5, (event.clientY - rect.top) / rect.height - .5))
          for (const [property, [a,b,unit]] of Object.entries(variables)) {
            element.style.setProperty(property, (a * x + b * y).toFixed(1) + unit)
          }
        }, options)
        element.addEventListener('pointerleave', reset, options)
      }
    }
    return () => controller.abort()
  }

  let started = false
  async function initialise() {
    if (started || reduced.matches) return
    started = true
    motionInterest.disconnect()
    try {
      await Promise.all([load('gsap.min.js'), load('ScrollTrigger.min.js')])
    } catch {
      return
    }
    const { gsap, ScrollTrigger, portfolio } = window
    if (!gsap || !ScrollTrigger || !portfolio) return
    gsap.registerPlugin(ScrollTrigger)

    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => sectionMotion(gsap))
    media.add('(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      parallaxMotion(gsap)
      const stopPointer = pointerMotion()
      let stopped = false
      let stopLenis
      load('lenis.min.js').then(() => {
        if (stopped || !window.Lenis) return
        const lenis = new Lenis({ lerp: .1, smoothWheel: true, syncTouch: false, anchors: false })
        const tick = time => { if (!document.hidden) lenis.raf(time * 1000) }
        lenis.on('scroll', ScrollTrigger.update)
        gsap.ticker.add(tick)
        portfolio.setLenis(lenis)
        stopLenis = () => {
          gsap.ticker.remove(tick)
          lenis.destroy()
          portfolio.setLenis(null)
        }
      }).catch(() => {})
      return () => {
        stopped = true
        stopPointer()
        stopLenis?.()
      }
    })
    media.add('(min-width: 991px) and (min-height: 715px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const cleanup = pinGallery(gsap, ScrollTrigger, portfolio)
      if (/^#work-(fitiq|earthpot)$/.test(location.hash)) {
        requestAnimationFrame(() => portfolio.followHash())
      }
      return cleanup
    })
    document.fonts.ready.then(() => { ScrollTrigger.refresh(); portfolio.requestUpdate() })
  }

  const motionInterest = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) initialise()
  }, { rootMargin: '0px 0px 5%' })
  motionInterest.observe(document.querySelector('#about'))
  for (const event of ['wheel', 'touchmove', 'keydown']) {
    window.addEventListener(event, initialise, { once: true, passive: true })
  }
  document.addEventListener('click', event => {
    if (event.target.closest('a[href^="#"]')) initialise()
  }, { passive: true })
  if (matchMedia('(min-width: 901px) and (pointer: fine)').matches) {
    if ('requestIdleCallback' in window) requestIdleCallback(initialise, { timeout: 1000 })
    else setTimeout(initialise, 350)
  }
  reduced.addEventListener('change', initialise)
})()
