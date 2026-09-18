extends Node2D

const PlayerScript := preload("res://scripts/player/Player.gd")
const CameraScript := preload("res://scripts/camera/FollowCamera.gd")
const VillageScript := preload("res://scripts/world/RainyVillage.gd")
const CanyonScript := preload("res://scripts/world/BurningCanyon.gd")
const CabinScript := preload("res://scripts/world/CabinInterior.gd")
const WeatherScript := preload("res://scripts/world/WeatherStorm.gd")
const EmberScript := preload("res://scripts/world/WeatherEmber.gd")
const HUDScript := preload("res://scripts/ui/HUD.gd")
const WhisperScript := preload("res://scripts/ui/Whisper.gd")
const RewardScript := preload("res://scripts/ui/RewardBurst.gd")
const TitleScript := preload("res://scripts/ui/TitleCard.gd")
const ClueCardScript := preload("res://scripts/ui/ClueCard.gd")
const JournalScript := preload("res://scripts/ui/Journal.gd")
const MapScript := preload("res://scripts/ui/MapView.gd")
const LockScript := preload("res://scripts/ui/SymbolLock.gd")

var _player: CharacterBody2D
var _cam
var _hud
var _village
var _canyon
var _cabin
var _weather
var _embers
var _modulate: CanvasModulate
var _fade: ColorRect
var _reward
var _clues
var _map
var _lock
var _busy := false
var _return_pos := Vector2.ZERO


func _ready() -> void:
	randomize()
	_modulate = CanvasModulate.new()
	_modulate.color = Color(0.78, 0.86, 0.92)
	add_child(_modulate)
	_player = PlayerScript.new()
	_player.assemble()
	_player.facing = Vector2.UP
	_cam = CameraScript.new()
	add_child(_cam)
	_weather = WeatherScript.new()
	add_child(_weather)
	_weather.struck.connect(_on_lightning)
	_embers = EmberScript.new()
	add_child(_embers)
	_hud = HUDScript.new()
	add_child(_hud)
	_hud.joystick.moved.connect(_player.set_joystick)
	_hud.interact_pressed.connect(_try_interact)
	_hud.player = _player
	add_child(WhisperScript.new())
	add_child(JournalScript.new())
	_clues = ClueCardScript.new()
	add_child(_clues)
	_map = MapScript.new()
	add_child(_map)
	_lock = LockScript.new()
	add_child(_lock)
	_lock.solved.connect(_on_lock_solved)
	_lock.cancelled.connect(_on_lock_cancelled)
	_reward = RewardScript.new()
	add_child(_reward)
	_make_fade()
	if GameState.current_island_id == "burning_canyon":
		_open_canyon(true)
	else:
		_open_village(true)
	await _intro()


func _intro() -> void:
	_player.locked = true
	_hud.set_intro_hidden(true)
	var bounds := CanyonScript.WORLD if GameState.current_island_id == "burning_canyon" else VillageScript.WORLD
	_cam.setup(_player, bounds, 1.22, false)
	await _fade_to(0.0, 0.45)
	var card = TitleScript.new()
	add_child(card)
	await card.play()
	_hud.set_intro_hidden(false)
	_player.locked = false


func _make_fade() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 80
	add_child(layer)
	_fade = ColorRect.new()
	_fade.color = Color(0.04, 0.07, 0.09, 1)
	_fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_fade)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("interact"):
		_try_interact()


func _try_interact() -> void:
	if _busy or (_player and _player.locked):
		return
	if GameState.nearby and GameState.nearby.has_method("try_activate"):
		GameState.nearby.try_activate()


func _open_village(first: bool) -> void:
	GameState.location = "village"
	Sfx.outdoor()
	_free_place()
	_village = VillageScript.new()
	add_child(_village)
	_village.build()
	_village.used.connect(_on_used)
	var dest: Vector2 = VillageScript.SPAWN if first or _return_pos == Vector2.ZERO else _return_pos
	_put_player(_village.mid, dest)
	if first:
		_player.facing = Vector2.UP
	_cam.setup(_player, VillageScript.WORLD, 1.22, false)
	_weather.setup(_player)
	_weather.set_active(true)
	if _embers:
		_embers.set_active(false)
	_modulate.color = Color(0.78, 0.86, 0.92)


func _open_canyon(first: bool) -> void:
	GameState.location = "canyon"
	Sfx.heat()
	_free_place()
	_canyon = CanyonScript.new()
	add_child(_canyon)
	_canyon.build()
	_canyon.used.connect(_on_used)
	_put_player(_canyon.mid, CanyonScript.SPAWN)
	if first:
		_player.facing = Vector2.UP
	_cam.setup(_player, CanyonScript.WORLD, 1.22, false)
	if _weather:
		_weather.set_active(false)
	_embers.setup(_player)
	_embers.set_active(true)
	_modulate.color = Color(1.08, 0.78, 0.62)


func _open_cabin() -> void:
	_return_pos = _player.global_position + Vector2(16, 48)
	GameState.location = "cabin"
	SaveManager.discover("abandoned_cabin")
	Sfx.door()
	_free_place()
	_cabin = CabinScript.new()
	add_child(_cabin)
	_cabin.build()
	_cabin.used.connect(_on_used)
	_put_player(_cabin.mid, CabinScript.SPAWN)
	_player.facing = Vector2.UP
	_cam.setup(_player, CabinScript.WORLD, 1.48, true)
	_weather.set_active(false)
	Sfx.indoor()
	_modulate.color = Color(1.06, 0.9, 0.72)


func _free_place() -> void:
	GameState.set_nearby(null)
	if _player.get_parent():
		_player.get_parent().remove_child(_player)
		add_child(_player)
	if _village and is_instance_valid(_village):
		_village.queue_free()
		_village = null
	if _canyon and is_instance_valid(_canyon):
		_canyon.queue_free()
		_canyon = null
	if _cabin and is_instance_valid(_cabin):
		_cabin.queue_free()
		_cabin = null


func _put_player(parent: Node, pos: Vector2) -> void:
	var old := _player.get_parent()
	if old:
		old.remove_child(_player)
	parent.add_child(_player)
	_player.position = pos


func _on_lightning() -> void:
	if GameState.location != "village":
		return
	Sfx.thunder()
	var previous := _modulate.color
	_modulate.color = Color(0.94, 0.96, 1.0)
	await get_tree().create_timer(0.08).timeout
	if is_instance_valid(_modulate) and GameState.location == "village":
		_modulate.color = previous


func _fade_to(alpha: float, seconds: float) -> void:
	var tw := create_tween()
	tw.tween_property(_fade, "color:a", alpha, seconds)
	await tw.finished


func _transition(to_cabin: bool) -> void:
	if _busy:
		return
	_busy = true
	_player.locked = true
	await _fade_to(1.0, 0.34)
	if to_cabin:
		_open_cabin()
	else:
		Sfx.door()
		_open_village(false)
	await _fade_to(0.0, 0.4)
	_player.locked = false
	_busy = false


func _on_used(id: String) -> void:
	match id:
		"enter_cabin":
			_transition(true)
		"exit_cabin":
			_transition(false)
		"footprints":
			ClueJournal.collect("footprints")
		"lantern":
			ClueJournal.collect("lantern")
		"tree_symbol":
			ClueJournal.collect("tree_symbol")
		"river_paper":
			_clues.observe("Torn paper", "West. An open door.")
		"shopkeeper":
			_clues.observe("Shopkeeper", "Night like this, you keep walking.")
		"child":
			_clues.observe("Kid", "Those prints aren't from this morning.")
		"fisherman":
			if GameState.map_found():
				_clues.observe("Fisherman", "The river bends where the old trees drink.")
			else:
				_clues.observe("Fisherman", "Can't hear my own thoughts.")
		"shop_door", "home_door":
			_clues.observe("Door", "Shut for the storm.")
		"village_sign":
			_clues.observe("Sign", "The paint has run.")
		"old_well":
			SaveManager.discover("hidden_well")
			_clues.observe("Well", "Rain in a black circle.")
		"cabin_map":
			_inspect_map()
		"fireplace":
			_clues.observe("Fireplace", "The fire has been cold for a long time.")
		"cabin_books":
			_clues.observe("Books", "Most of the pages have been torn out.")
		"muddy_boots":
			_clues.observe("Boots", "Still muddy.")
		"painting":
			_clues.observe("Painting", "Three trunks. Dark water.")
		"cupboard":
			_clues.observe("Cupboard", "A missing hook.")
		"old_papers":
			_clues.observe("Papers", "West. Then nothing.")
		"cabin_window":
			_clues.observe("Window", "The storm hasn't stopped.")
		"three_trees":
			_inspect_trees()
		"village_chest", "storm_chest", "canyon_chest":
			_open_chest()
		"canyon_hut":
			_clues.observe("Hut", "Too hot to stay.")
		"canyon_sign":
			_clues.observe("Sign", "Keep the vents cold.")
		_:
			if id.begins_with("storm_lamp_"):
				_light_lamp(id)
			elif id.begins_with("canyon_vent_"):
				_douse_vent(id)


func _inspect_map() -> void:
	if not ClueJournal.has("treasure_map"):
		ClueJournal.collect("treasure_map")
		GameState.add_item("treasure_map")
	_player.locked = true
	_map.show_map()
	await _map.closed
	_player.locked = false


func _inspect_trees() -> void:
	_clues.observe("Trees", "Three old trunks. The river leans in.")


func _douse_vent(id: String) -> void:
	if not GameState.douse_vent(id):
		return
	Wallet.earn(40, "vent")
	Sfx.mystery()
	if _canyon and _canyon.has_method("refresh_vent"):
		_canyon.refresh_vent(id)
	if GameState.vents_done() and _canyon and _canyon.has_method("reveal_chest"):
		_canyon.reveal_chest()
		_clues.observe("Forge", "A chest cooled in the square.")


func _light_lamp(id: String) -> void:
	if not GameState.light_lamp(id):
		return
	Wallet.earn(40, "lamp")
	Sfx.mystery()
	if _village and _village.has_method("refresh_lamp"):
		_village.refresh_lamp(id)
	if GameState.lamps_done() and _village and _village.has_method("reveal_chest"):
		_village.reveal_chest()
		_clues.observe("Chest", "A chest woke in the square.")


func _set_ui_block(on: bool) -> void:
	GameState.ui_blocking = on
	if _hud:
		_hud.set_blocking(on)


func _open_chest() -> void:
	_player.locked = true
	_set_ui_block(true)
	_lock.open_lock()


func _on_lock_cancelled() -> void:
	_set_ui_block(false)
	_player.locked = false


func _on_lock_solved() -> void:
	_set_ui_block(false)
	_player.locked = false
	var id := GameState.chest_id()
	if GameState.has_treasure(id):
		_reward.play(_player.global_position, 80)
		_clues.observe("Again", "A little more gold.")
		return
	GameState.add_treasure(id)
	GameState.add_item("map_fragment")
	GameState.add_item("golden_key")
	_reward.play(_player.global_position, 500)
	await get_tree().create_timer(1.4).timeout
	if GameState.current_island_id == "burning_canyon":
		_clues.observe("Heat", "The vents stay dark.")
	else:
		_clues.observe("Stillness", "The lanterns hold.")
