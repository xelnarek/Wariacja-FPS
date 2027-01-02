# Narrator and recurring combat audio

- Automatic 12-kill Bell → weapon special → catharsis/echo → execution runs without repeating voice lines. Every weapon has a short distinct noise, impact and metallic transient, with existing Bell and catharsis SFX preserved. The SFX uses master/SFX volume, not narrator volume.
- Polish recordings: 32 clips, including six new AI Voice Generator Deep recordings (brazierLit, brazierBlast, perfectDodge, death2, death3, wave2). Only new clips normalized to compatible mono MP3; old recordings preserved. The brazier lines complete the localized recording inventory but their dormant gameplay events are not invented. Perfect dodge speaks at most once per run.
- Death cycles through three distinct texts; wave through two with a 45-second gap. Other repeatable events have a 30-second per-line interval. Critical contextual narration remains prioritized. No faux Polish device voice on missing audio.
- Actual clip duration keeps Polish captions visible long enough. Decoded clips are reused, cancelled playback cannot race back in after mute/skip, and the optional English device fallback respects master volume.
