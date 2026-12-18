    // A last-city defeat and its takeover are one headline, but two history entries.
    if(story?.type==='灭国' && story.warRecordId && validTile(story.at)){
      const takeover=bySequence.get(story.sequence-1);
      if(takeover?.type==='占领' && takeover.warRecordId===story.warRecordId &&
        takeover.tick===story.tick && takeover.at===story.at){
        story={...story,message:takeover.message+' '+story.message};
      }
    }
