class_name IslandTools
extends CanvasLayer

signal bought(id: String)

const ITEMS := [
	{ "id": "flashlight", "name": "Flashlight", "cost": 100, "line": "A little more road." },
	{ "id": "temp_map", "name": "Temporary map", "cost": 150, "line": "The water remembers." },
	{ "id": "glass", "name": "Magnifying glass", "cost": 250, "line": "Reach a little farther." },
	{ "id": "extra_time", "name": "Extra time", "cost": 300, "line": "The night slows." },
	{ "id": "hint", "name": "Hint", "cost": 200, "line": "A nudge. Not an answer." },
]

var owned: Dictionary = {}
var _root: Control
var _open := false
var _panel: ColorRect
var _toggle: Button


func _ready() -> void:
	layer = 42
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	_toggle = Button.new()
	_toggle.text = "Tools"
	_toggle.custom_minimum_size = Vector2(92, 36)
	_toggle.pressed.connect(_toggle_panel)
	_root.add_child(_toggle)
	_panel = ColorRect.new()
	_panel.color = Color(0.07, 0.09, 0.12, 0.92)
	_panel.visible = false
	_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.add_child(_panel)
	var y := 16.0
	var title := Label.new()
	title.text = "Optional. You do not need these."
	title.add_theme_font_size_override("font_size", 14)
	title.add_theme_color_override("font_color", Color(0.82, 0.88, 0.92, 0.8))
	title.position = Vector2(16, y)
	title.size = Vector2(280, 22)
	_panel.add_child(title)
	y = 44.0
	for item in ITEMS:
		var btn := Button.new()
		btn.text = "%s  ·  %s" % [item.name, item.cost]
		btn.position = Vector2(16, y)
		btn.size = Vector2(268, 40)
		btn.pressed.connect(_buy.bind(str(item.id), int(item.cost), str(item.line)))
		_panel.add_child(btn)
		y += 46.0
	_layout()


func _process(_delta: float) -> void:
	_layout()


func _layout() -> void:
	var vs := get_viewport().get_visible_rect().size
	if vs.x < 8.0:
		return
	_toggle.position = Vector2(vs.x - 118, 16)
	_toggle.size = Vector2(96, 36)
	_panel.size = Vector2(300, 292)
	_panel.position = Vector2(vs.x - 318, 58)


func _toggle_panel() -> void:
	_open = not _open
	_panel.visible = _open
	GameState.ui_blocking = _open


func _buy(id: String, cost: int, line: String) -> void:
	if owned.get(id, false) and id != "hint":
		GameState.say("You already have that.")
		return
	if not Wallet.spend(cost, id):
		GameState.say("Not enough coins.")
		return
	owned[id] = true
	GameState.say(line)
	bought.emit(id)
	if id != "hint":
		_open = false
		_panel.visible = false
		GameState.ui_blocking = false
