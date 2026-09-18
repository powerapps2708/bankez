extends Node3D

const PlayerScript := preload("res://scripts/tp/TPPlayer.gd")
const CameraScript := preload("res://scripts/tp/TPCamera.gd")
const WorldScript := preload("res://scripts/tp/RainyWorld3D.gd")
const WeatherScript := preload("res://scripts/tp/WeatherRain3D.gd")
const MysteryScript := preload("res://scripts/tp/MysteryBoat.gd")
const HUDScript := preload("res://scripts/ui/HUD.gd")
const WhisperScript := preload("res://scripts/ui/Whisper.gd")
const RewardScript := preload("res://scripts/ui/RewardBurst.gd")
const ClueCardScript := preload("res://scripts/ui/ClueCard.gd")

var _player: CharacterBody3D
var _cam: Camera3D
var _world
var _weather
var _hud
var _clues
var _reward
var _mystery
var _fade: ColorRect
var _busy := false
var _flash: OmniLight3D
var _was_inside := false


func _ready() -> void:
	randomize()
	_player = PlayerScript.new()
	_player.assemble()
	_player.position = WorldScript.SPAWN
	_player.rotation.y = 0.0
	add_child(_player)
	_cam = CameraScript.new()
	add_child(_cam)
	_cam.setup(_player)
	_world = WorldScript.new()
	add_child(_world)
	_world.build()
	_world.used.connect(_on_used)
	_weather = WeatherScript.new()
	add_child(_weather)
	_weather.setup(_player)
	_mystery = MysteryScript.new()
	add_child(_mystery)
	_mystery.begin()
	_hud = HUDScript.new()
	add_child(_hud)
	_hud.joystick.moved.connect(_player.set_joystick)
	_hud.look.connect(_on_look)
	_hud.interact_pressed.connect(_try_interact)
	_hud.player = _player
	add_child(WhisperScript.new())
	_clues = ClueCardScript.new()
	add_child(_clues)
	_reward = RewardScript.new()
	add_child(_reward)
	_flash = OmniLight3D.new()
	_flash.light_color = Color(0.92, 0.95, 1.0)
	_flash.light_energy = 0.0
	_flash.omni_range = 8.0
	_flash.position = Vector3(0, 1.6, 0.4)
	_player.add_child(_flash)
	_make_fade()
	Sfx.outdoor()
	await _intro()


func _physics_process(_delta: float) -> void:
	if _world == null or _player == null or _cam == null:
		return
	var now: bool = _world.inside_house(_player.global_position)
	_cam.indoor = now
	if now == _was_inside:
		return
	_was_inside = now
	if _weather:
		_weather.visible = not now
	if now:
		Sfx.indoor()
	else:
		Sfx.outdoor()


func _intro() -> void:
	_player.locked = true
	_hud.set_intro_hidden(true)
	await _fade_to(0.0, 0.45)
	_hud.set_intro_hidden(false)
	_player.locked = false


func _make_fade() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 80
	add_child(layer)
	_fade = ColorRect.new()
	_fade.color = Color(0.05, 0.07, 0.1, 1)
	_fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_fade)


func _fade_to(alpha: float, dur: float) -> void:
	var tw := create_tween()
	tw.tween_property(_fade, "color:a", alpha, dur)
	await tw.finished


func _on_look(yaw: float, pitch: float) -> void:
	if _cam and _cam.has_method("add_look"):
		_cam.add_look(yaw, pitch)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("interact"):
		_try_interact()


func _try_interact() -> void:
	if _busy or (_player and _player.locked):
		return
	if GameState.nearby and GameState.nearby.has_method("try_activate"):
		GameState.nearby.try_activate()


func _on_used(id: String) -> void:
	match id:
		"inn_hearth":
			_clues.observe("Warmth", "Someone left in a hurry. The fire was built high.")
		"old_well":
			_clues.observe("Old well", "The bucket is still wet. Not from the rain.")
		"empty_dock":
			_inspect("empty_dock")
			if _mystery.ready_to_close():
				_close_case()
		_:
			_inspect(id)


func _inspect(id: String) -> void:
	var meta: Dictionary = _mystery.inspect(id)
	var title := str(meta.get("title", ""))
	var body := str(meta.get("body", ""))
	if title == "":
		return
	_clues.observe(title, body)
	_mark_dock()


func _mark_dock() -> void:
	if not _mystery.ready_to_close():
		return
	for area in _world.interacts:
		if area is Area3D and str(area.get("id")) == "empty_dock":
			area.verb = "Understand"
			if GameState.nearby == area:
				GameState.set_nearby(area)


func _close_case() -> void:
	if _mystery.closed:
		return
	var pay: int = int(_mystery.close_case())
	if pay <= 0:
		return
	_clues.observe("The missing boat", "Taken before dawn. The water still knows the way.")
	await get_tree().create_timer(0.6).timeout
	_reward.play_ui(pay, "CASE CLOSED")
