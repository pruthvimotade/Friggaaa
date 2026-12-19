fetch('/api/health').then(r=>r.json()).then(d=>document.title=d.ready?'OpportunityOS':'Offline')
