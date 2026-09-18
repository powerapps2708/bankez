class_name IslandHUD
extends CanvasLayer

const JoystickScript := preload("res://scripts/ui/VirtualJoystick.gd")
const LookScript := preload("res://scripts/ui/CameraLook.gd")

signal interact_pressed
signal look(yaw: float, pitch: float)

var _coins: Label
var _coin_wrap: ColorRect
var _name: Label
var _goal: Label
var _interact: Button
var _coin_display := 0
var _coin_target := 0
var _root: Control
var _last_size := Vector2.ZERO
var joystick
var look_pad
var player: Node
var hidden_for_intro := false


func _ready() -> void:
	layer = 40
	_build()
	_coin_display = Wallet.balance()
	_coin_target = _coin_display
	Wallet.coins_changed.connect(_on_coins)
	GameState.quest_changed.connect(_refresh_goal)
	_redraw_coins()
	_refresh_goal()
	_layout()


func _build() -> void:
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.name = "Root"
	add_child(_root)

	_coin_wrap = ColorRect.new()
	_coin_wrap.color = Color(0.08, 0.1, 0.12, 0.62)
	_coin_wrap.size = Vector2(168, 40)
	_root.add_child(_coin_wrap)
	_coins = Label.new()
	_coins.add_theme_font_size_override("font_size", 20)
	_coins.add_theme_color_override("font_color", Color(1, 0.86, 0.42))
	_root.add_child(_coins)
	_name = Label.new()
	_name.text = GameState.island_name()
	_name.add_theme_font_size_override("font_size", 14)
	_name.add_theme_color_override("font_color", Color(0.9, 0.94, 0.96, 0.75))
	_root.add_child(_name)
	_goal = Label.new()
	_goal.add_theme_font_size_override("font_size", 20)
	_goal.add_theme_color_override("font_color", Color.WHITE)
	_goal.add_theme_color_override("font_shadow_color", Color(0.02, 0.04, 0.06, 0.85))
	_root.add_child(_goal)

	joystick = JoystickScript.new()
	joystick.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.add_child(joystick)
	look_pad = LookScript.new()
	look_pad.mouse_filter = Control.MOUSE_FILTER_STOP
	look_pad.look.connect(func(yaw: float, pitch: float) -> void: look.emit(yaw, pitch))
	_root.add_child(look_pad)

	_interact = Button.new()
	_interact.visible = false
	_interact.add_theme_font_size_override("font_size", 24)
	_interact.add_theme_color_override("font_color", Color.WHITE)
	_interact.add_theme_color_override("font_hover_color", Color.WHITE)
	_interact.add_theme_color_override("font_pressed_color", Color.WHITE)
	_interact.add_theme_color_override("font_focus_color", Color.WHITE)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.08, 0.12, 0.14, 0.62)
	sb.corner_radius_top_left = 28
	sb.corner_radius_top_right = 28
	sb.corner_radius_bottom_left = 28
	sb.corner_radius_bottom_right = 28
	sb.border_width_left = 0
	sb.border_width_right = 0
	sb.border_width_top = 0
	sb.border_width_bottom = 0
	_interact.add_theme_stylebox_override("normal", sb)
	_interact.add_theme_stylebox_override("hover", sb)
	_interact.add_theme_stylebox_override("pressed", sb)
	_interact.pressed.connect(func() -> void: interact_pressed.emit())
	_root.add_child(_interact)
	GameState.nearby_changed.connect(_on_nearby)


func _layout() -> void:
	var vs := get_viewport().get_visible_rect().size
	if vs.x < 8.0 or vs.y < 8.0:
		return
	_last_size = vs
	_coin_wrap.position = Vector2(20, 16)
	_coins.position = Vector2(32, 22)
	_name.position = Vector2(28, 58)
	_name.size = Vector2(220, 22)
	_goal.size = Vector2(minf(vs.x - 200.0, 480.0), 32.0)
	_goal.position = Vector2((vs.x - _goal.size.x) * 0.5, 18)
	joystick.position = Vector2.ZERO
	joystick.size = Vector2(vs.x * 0.52, vs.y)
	joystick.radius = clampf(minf(vs.x, vs.y) * 0.12, 72.0, 110.0)
	if joystick.has_method("snap_rest"):
		joystick.snap_rest()
	if look_pad:
		look_pad.position = Vector2(vs.x * 0.52, 0)
		look_pad.size = Vector2(vs.x * 0.48, vs.y - 196.0)
	var btn := Vector2(132, 132)
	_interact.size = btn
	_interact.position = Vector2(vs.x - btn.x - 28, vs.y - btn.y - 28)


func set_intro_hidden(hide: bool) -> void:
	hidden_for_intro = hide
	if _root:
		_root.visible = not hide


func set_blocking(on: bool) -> void:
	if joystick:
		joystick.visible = not on
		if on and joystick.has_method("_release"):
			joystick._release()
	if on and _interact:
		_interact.visible = false
	elif not on:
		_on_nearby(GameState.nearby)


func _process(delta: float) -> void:
	var vs := get_viewport().get_visible_rect().size
	if vs != _last_size:
		_layout()
	if GameState.ui_blocking and _interact:
		_interact.visible = false
	if _coin_display != _coin_target:
		var step := maxi(1, int(abs(_coin_target - _coin_display) * delta * 6.0))
		if _coin_display < _coin_target:
			_coin_display = mini(_coin_display + step, _coin_target)
		else:
			_coin_display = maxi(_coin_display - step, _coin_target)
		_redraw_coins()


func _on_coins(balance: int) -> void:
	_coin_target = balance


func _on_nearby(node: Node) -> void:
	if GameState.ui_blocking:
		_interact.visible = false
		return
	if node == null:
		_interact.visible = false
		return
	_interact.visible = true
	_interact.text = str(node.get("verb")).to_upper() if node.get("verb") else "INSPECT"


func _refresh_goal() -> void:
	if _goal:
		_goal.text = GameState.goal_text()


func _redraw_coins() -> void:
	_coins.text = "●  %s" % _format(_coin_display)


func _format(n: int) -> String:
	var s := str(n)
	var out := ""
	var i := 0
	for idx in range(s.length() - 1, -1, -1):
		if i > 0 and i % 3 == 0:
			out = "," + out
		out = s[idx] + out
		i += 1
	return out
