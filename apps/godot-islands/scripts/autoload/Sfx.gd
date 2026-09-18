extends Node

## Generated ambience. No second wallet, no quiz audio — weather and place only.

var _rain: AudioStreamPlayer
var _oneshot: AudioStreamPlayer
var _indoor := false


func _ready() -> void:
	_rain = _player(_rain_stream(), -34.0)
	_oneshot = AudioStreamPlayer.new()
	_oneshot.bus = "Master"
	add_child(_oneshot)
	_rain.play()


func outdoor() -> void:
	_indoor = false
	_rain.volume_db = -34.0


func heat() -> void:
	_indoor = false
	_rain.volume_db = -50.0


func indoor() -> void:
	_indoor = true
	_rain.volume_db = -46.0


func thunder() -> void:
	pass


func door() -> void:
	_oneshot.stream = _door_stream()
	_oneshot.volume_db = -10.0
	_oneshot.play()


func coin() -> void:
	_oneshot.stream = _coin_stream()
	_oneshot.volume_db = -8.0
	_oneshot.play()


func mystery() -> void:
	_oneshot.stream = _tone_stream(220.0, 0.55)
	_oneshot.volume_db = -16.0
	_oneshot.play()


func chest() -> void:
	_oneshot.stream = _chest_stream()
	_oneshot.volume_db = -8.0
	_oneshot.play()


func step(_moving: bool, _delta: float) -> void:
	pass


func _player(stream: AudioStream, db: float) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.stream = stream
	p.volume_db = db
	p.bus = "Master"
	add_child(p)
	return p


func _pcm16(samples: PackedFloat32Array, mix_rate: int, loop: bool) -> AudioStreamWAV:
	var bytes := PackedByteArray()
	bytes.resize(samples.size() * 2)
	for i in samples.size():
		var s := clampi(int(samples[i] * 32767.0), -32768, 32767)
		bytes[i * 2] = s & 255
		bytes[i * 2 + 1] = (s >> 8) & 255
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = mix_rate
	stream.stereo = false
	stream.data = bytes
	if loop:
		stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
		stream.loop_begin = 0
		stream.loop_end = samples.size()
	return stream


func _rain_stream() -> AudioStreamWAV:
	# Dheemi baarish: warm brown hush + light pitter on leaves.
	var n := 44100
	var s := PackedFloat32Array()
	s.resize(n)
	var hush := 0.0
	var hush2 := 0.0
	var drop := 0.0
	var drop_f := 0.0
	for i in n:
		hush = hush * 0.994 + (randf() * 2.0 - 1.0) * 0.01
		hush2 = hush2 * 0.991 + hush * 0.018
		if drop > 0.001:
			drop *= 0.93
			drop_f += 0.09
		else:
			drop = 0.0
			if randf() < 0.0012:
				drop = randf_range(0.012, 0.028)
				drop_f = randf_range(0.04, 0.1)
		var tick := sin(float(i) * drop_f) * drop if drop > 0.0 else 0.0
		s[i] = clampf(hush2 * 0.5 + tick, -1.0, 1.0)
	return _pcm16(s, 22050, true)


func _wind_stream() -> AudioStreamWAV:
	var n := 22050
	var s := PackedFloat32Array()
	s.resize(n)
	var acc := 0.0
	for i in n:
		acc = acc * 0.97 + (randf() * 2.0 - 1.0) * 0.02
		var wob := sin(i * 0.0014) * 0.04
		s[i] = clampf(acc * 0.35 + wob, -1.0, 1.0)
	return _pcm16(s, 22050, true)


func _fire_stream() -> AudioStreamWAV:
	var n := 16000
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var crack := 0.0
		if randf() < 0.012:
			crack = randf() * 0.5
		s[i] = (randf() * 2.0 - 1.0) * 0.08 + crack
	return _pcm16(s, 16000, true)


func _thunder_stream() -> AudioStreamWAV:
	var n := 28000
	var s := PackedFloat32Array()
	s.resize(n)
	var acc := 0.0
	for i in n:
		var env := 1.0 - float(i) / float(n)
		env = env * env
		acc = acc * 0.96 + (randf() * 2.0 - 1.0) * 0.2
		s[i] = clampf(acc * env, -1.0, 1.0)
	return _pcm16(s, 22050, false)


func _step_stream() -> AudioStreamWAV:
	var n := 1800
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var env := 1.0 - float(i) / float(n)
		s[i] = (randf() * 2.0 - 1.0) * 0.45 * env * env
	return _pcm16(s, 22050, false)


func _door_stream() -> AudioStreamWAV:
	var n := 12000
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var t := float(i) / 22050.0
		var env := 1.0 - float(i) / float(n)
		s[i] = sin(TAU * (180.0 + t * 90.0) * t) * env * 0.35 + (randf() * 2.0 - 1.0) * 0.08 * env
	return _pcm16(s, 22050, false)


func _coin_stream() -> AudioStreamWAV:
	var n := 9000
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var t := float(i) / 22050.0
		var env := 1.0 - float(i) / float(n)
		var f := 880.0 if i < 3500 else 1174.0
		s[i] = sin(TAU * f * t) * env * 0.4
	return _pcm16(s, 22050, false)


func _chest_stream() -> AudioStreamWAV:
	var n := 14000
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var t := float(i) / 22050.0
		var env := 1.0 - float(i) / float(n)
		s[i] = sin(TAU * (90.0 + t * 40.0) * t) * env * 0.4 + (randf() * 2.0 - 1.0) * 0.12 * env
	return _pcm16(s, 22050, false)


func _tone_stream(hz: float, seconds: float) -> AudioStreamWAV:
	var n := int(22050 * seconds)
	var s := PackedFloat32Array()
	s.resize(n)
	for i in n:
		var t := float(i) / 22050.0
		var env := sin(PI * float(i) / float(n))
		s[i] = sin(TAU * hz * t) * env * 0.28
	return _pcm16(s, 22050, false)
