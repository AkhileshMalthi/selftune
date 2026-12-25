from transformers import DataCollatorForLanguageModeling

IGNORED_LABEL = -100


class KeepEndOfTextCollator(DataCollatorForLanguageModeling):
    """The default collator also ignores the end token, because it doubles as the pad token."""

    def torch_call(self, examples):
        batch = super().torch_call(examples)
        batch["labels"] = batch["input_ids"].masked_fill(batch["attention_mask"] == 0, IGNORED_LABEL)
        return batch
