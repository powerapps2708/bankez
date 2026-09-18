class_name IslandWell
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")

signal used(id: String)


func configure(pos: Vector2) -> void:
	position = pos
	Draw.oval(self, Vector2(0, 10), 32, 12, Color(0.04, 0.03, 0.03, 0.4), 0)
	Draw.oval(self, Vector2(0, 0), 30, 16, Color(0.32, 0.3, 0.3), 2)
	Draw.oval(self, Vector2(0, 0), 18, 10, Color(0.06, 0.1, 0.14), 3)
	Draw.box(self, Vector2(-28, -8), Vector2(56, 8), Color(0.3, 0.18, 0.1), 4, Draw.wood())
	Draw.box(self, Vector2(-4, -36), Vector2(8, 32), Color(0.26, 0.16, 0.08), 4, Draw.wood())
	Draw.box(self, Vector2(-22, -40), Vector2(44, 8), Color(0.28, 0.16, 0.09), 5, Draw.wood())
	var cup := Draw.box(self, Vector2(16, -6), Vector2(8, 10), Color(0.45, 0.46, 0.48), 6)
	cup.rotation = 0.2
	Draw.blocker(self, Rect2(-24, -8, 48, 20))
	var area = InteractableScript.new()
	area.setup("old_well", "Inspect", 54.0)
	area.activated.connect(func(id: String) -> void: used.emit(id))
	add_child(area)
