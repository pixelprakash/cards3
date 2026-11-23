Postcard front (batch item 23): made by the app from the answers. No AI service.

Size: 1500 x 1000 px. Layers, bottom to top:
1. Sky: the launch painting (same for all postcards).
2. Colour key: a soft wash in the colour pair of the jar with the most tokens on S30.
   If two jars tie, the first jar in screen order wins (TOK_P, TOK_A, TOK_S, TOK_K, TOK_E, TOK_R).
3. Main scene: the option scene of PLC_MAIN (S15), large, in the centre.
4. Figures: the option scene of PEO_MAIN (S10) on the left, and of GOV_Q1 (S06) on the right.
5. River line: a thin blue line along the bottom.
6. Name: the final name (S38) in Fraunces italic on an arc above the sun, "2040" under it.
   Long names use a smaller size: 74, 60 or 48 px.

Seed: a number from the internal session id moves the figures and the mist a little.
Two participants with the same answers get slightly different postcards.

Fallbacks (answer skipped, typed by the participant, or no picture):
  place = PUBLIC, left figures = PEER, right figures = ALL.
  If PEO_MAIN is "No single group" (NONE), use the first chosen group.

Store with the session: PC_PLACE, PC_PEOPLE, PC_GOV, PC_JAR, PC_SEED.

Files:
  layer_map.csv                       every answer code and its layer file
  layers/                             the sky and the scene for each code
  examples/                           6 worked examples and examples.json (the answers used)
  postcard_compositor_reference.py    the method in Python (functions resolve and compose).
                                      Port it to canvas in the browser, or run it on the server.

Back of the postcard: see the S40 spec (From: [Name], 2040 / To: Today, headline, stamp, postmark, thank-you line).
